-- =====================================================================
-- Control de Gastos de la Casa — Esquema de base de datos (Supabase)
-- Ejecutar completo en: Supabase > SQL Editor > New query
-- Diseñado para un hogar de 2 miembros.
-- =====================================================================


-- ---------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------
-- gasto     : gasto compartido (mercado, servicios...). Se reparte según porcentaje_pagador.
-- prestamo  : uno le presta plata al otro. El otro debe el 100%.
-- abono     : uno le paga al otro para bajar la deuda. Matemáticamente igual a un préstamo:
--             quien recibe la plata "queda debiendo" ese valor, lo que cancela su saldo a favor.
create type tipo_movimiento as enum ('gasto', 'prestamo', 'abono');

-- pendiente : generado automáticamente por un gasto recurrente, falta confirmar valor real y quién pagó.
-- confirmado: cuenta para saldos y para "real" del presupuesto.
-- omitido   : el recurrente no aplicó ese mes (no se borra, para que no se vuelva a generar).
create type estado_movimiento as enum ('pendiente', 'confirmado', 'omitido');

-- ---------------------------------------------------------------------
-- Tablas
-- ---------------------------------------------------------------------
create table hogares (
  id         uuid primary key default gen_random_uuid(),
  nombre     text not null,
  creado_en  timestamptz not null default now()
);

create table miembros (
  id        uuid primary key default gen_random_uuid(),
  hogar_id  uuid not null references hogares(id) on delete cascade,
  user_id   uuid unique,               -- se vincula a auth.users al primer inicio de sesión (trigger abajo)
  nombre    text not null,
  email     text not null unique
);

-- Funciones auxiliares (security definer para evitar recursión con RLS de miembros)
create or replace function mi_hogar() returns uuid
language sql stable security definer set search_path = public as $$
  select hogar_id from miembros where user_id = auth.uid() limit 1
$$;

create or replace function mi_miembro() returns uuid
language sql stable security definer set search_path = public as $$
  select id from miembros where user_id = auth.uid() limit 1
$$;

create table categorias (
  id        uuid primary key default gen_random_uuid(),
  hogar_id  uuid not null default mi_hogar() references hogares(id) on delete cascade,
  nombre    text not null,
  color     text not null default '#64748b',
  activa    boolean not null default true,
  unique (hogar_id, nombre)
);

create table gastos_recurrentes (
  id                   uuid primary key default gen_random_uuid(),
  hogar_id             uuid not null default mi_hogar() references hogares(id) on delete cascade,
  descripcion          text not null,
  categoria_id         uuid not null references categorias(id),
  valor_estimado       numeric(14,2) not null check (valor_estimado > 0),
  pagado_por_habitual  uuid references miembros(id),
  porcentaje_pagador   numeric(5,2) not null default 50 check (porcentaje_pagador between 0 and 100),
  dia_vencimiento      int check (dia_vencimiento between 1 and 31),
  desde                date not null default current_date,   -- primer mes en que aplica
  activo               boolean not null default true,
  creado_en            timestamptz not null default now()
);

create table movimientos (
  id                  uuid primary key default gen_random_uuid(),
  hogar_id            uuid not null default mi_hogar() references hogares(id) on delete cascade,
  tipo                tipo_movimiento not null,
  estado              estado_movimiento not null default 'confirmado',
  fecha               date not null default current_date,
  periodo             date generated always as (date_trunc('month', fecha::timestamp)::date) stored,
  descripcion         text not null,
  categoria_id        uuid references categorias(id),
  valor               numeric(14,2) not null check (valor > 0),
  pagado_por          uuid references miembros(id),
  -- Porcentaje del valor que asume quien pagó. 50 = mitad y mitad.
  -- Para prestamo/abono siempre es 0 (el otro asume el 100%).
  porcentaje_pagador  numeric(5,2) not null default 50 check (porcentaje_pagador between 0 and 100),
  recurrente_id       uuid references gastos_recurrentes(id) on delete set null,
  -- Préstamo en cuotas: cada cuota es un préstamo confirmado con la fecha de su mes, así
  -- cada mes solo suma al saldo la cuota de ese mes. Las cuotas 2..N apuntan a la cuota 1;
  -- si se borra la cuota 1, se borra todo el préstamo.
  prestamo_id         uuid references movimientos(id) on delete cascade,
  notas               text,
  creado_por          uuid default mi_miembro() references miembros(id),
  creado_en           timestamptz not null default now(),

  constraint chk_confirmado_tiene_pagador check (estado <> 'confirmado' or pagado_por is not null),
  constraint chk_prestamo_abono_100 check (tipo = 'gasto' or porcentaje_pagador = 0),
  constraint chk_gasto_tiene_categoria check (tipo <> 'gasto' or categoria_id is not null),
  constraint chk_solo_gastos_recurrentes check (recurrente_id is null or tipo = 'gasto'),
  constraint chk_cuota_es_prestamo check (prestamo_id is null or tipo = 'prestamo')
);

-- Un recurrente genera como máximo un movimiento por mes
create unique index ux_mov_recurrente_periodo
  on movimientos (recurrente_id, periodo) where recurrente_id is not null;
create index ix_mov_hogar_periodo on movimientos (hogar_id, periodo);
create index ix_mov_prestamo on movimientos (prestamo_id) where prestamo_id is not null;

create table presupuestos (
  id            uuid primary key default gen_random_uuid(),
  hogar_id      uuid not null default mi_hogar() references hogares(id) on delete cascade,
  periodo       date not null check (extract(day from periodo) = 1),  -- primer día del mes
  categoria_id  uuid not null references categorias(id) on delete cascade,
  valor         numeric(14,2) not null check (valor >= 0),
  unique (hogar_id, periodo, categoria_id)
);

-- ---------------------------------------------------------------------
-- Seguridad (Row Level Security): cada usuario solo ve los datos de su hogar
-- ---------------------------------------------------------------------
alter table hogares            enable row level security;
alter table miembros           enable row level security;
alter table categorias         enable row level security;
alter table gastos_recurrentes enable row level security;
alter table movimientos        enable row level security;
alter table presupuestos       enable row level security;

create policy hogar_select on hogares  for select using (id = mi_hogar());
create policy miembros_select on miembros for select using (hogar_id = mi_hogar());

create policy categorias_all   on categorias         for all using (hogar_id = mi_hogar()) with check (hogar_id = mi_hogar());
create policy recurrentes_all  on gastos_recurrentes for all using (hogar_id = mi_hogar()) with check (hogar_id = mi_hogar());
create policy movimientos_all  on movimientos        for all using (hogar_id = mi_hogar()) with check (hogar_id = mi_hogar());
create policy presupuestos_all on presupuestos       for all using (hogar_id = mi_hogar()) with check (hogar_id = mi_hogar());

-- ---------------------------------------------------------------------
-- Vincular usuario de Supabase Auth con su registro en "miembros" (por email)
-- ---------------------------------------------------------------------
create or replace function public.vincular_miembro() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.miembros
     set user_id = new.id
   where lower(email) = lower(new.email) and user_id is null;
  return new;
end $$;

create trigger al_crear_usuario
  after insert on auth.users
  for each row execute function public.vincular_miembro();

-- ---------------------------------------------------------------------
-- Lógica de negocio (los cálculos viven aquí, no en el frontend)
-- ---------------------------------------------------------------------

-- Genera los movimientos "pendiente" de los gastos recurrentes para un mes.
-- Es idempotente: se puede llamar cada vez que se abre el mes.
create or replace function generar_recurrentes(p_periodo date) returns int
language plpgsql as $$
declare
  v_per   date := date_trunc('month', p_periodo::timestamp)::date;
  v_ult   int  := extract(day from (v_per + interval '1 month' - interval '1 day'))::int;
  v_count int;
begin
  insert into movimientos (hogar_id, tipo, estado, fecha, descripcion, categoria_id, valor,
                           pagado_por, porcentaje_pagador, recurrente_id)
  select r.hogar_id, 'gasto', 'pendiente',
         v_per + (least(coalesce(r.dia_vencimiento, 1), v_ult) - 1),
         r.descripcion, r.categoria_id, r.valor_estimado,
         r.pagado_por_habitual, r.porcentaje_pagador, r.id
    from gastos_recurrentes r
   where r.hogar_id = mi_hogar()
     and r.activo
     and date_trunc('month', r.desde::timestamp)::date <= v_per
  on conflict (recurrente_id, periodo) where recurrente_id is not null do nothing;

  get diagnostics v_count = row_count;
  return v_count;
end $$;

-- Resumen por miembro para un mes, con saldo acumulado.
--   saldo > 0  → el otro le debe a este miembro
--   saldo < 0  → este miembro le debe al otro
-- Regla: por cada movimiento confirmado, el que NO pagó le debe al que pagó
--        valor * (100 - porcentaje_pagador) / 100
create or replace function resumen_mes(p_periodo date)
returns table (
  miembro_id       uuid,
  nombre           text,
  pagado_gastos    numeric,  -- total de gastos compartidos que pagó en el mes
  parte_gastos     numeric,  -- lo que le correspondía asumir de los gastos del mes
  saldo_anterior   numeric,  -- arrastre de meses anteriores
  saldo_mes        numeric,  -- variación del mes (incluye préstamos y abonos)
  saldo_acumulado  numeric   -- saldo_anterior + saldo_mes
)
language sql stable as $$
  with par as (select date_trunc('month', p_periodo::timestamp)::date as per),
  mov as (
    select m.*, m.valor * (100 - m.porcentaje_pagador) / 100 as deuda_otro
      from movimientos m, par
     where m.hogar_id = mi_hogar()
       and m.estado = 'confirmado'
       and m.periodo <= par.per
  )
  select mb.id, mb.nombre,
    coalesce(sum(mov.valor) filter (where mov.tipo = 'gasto' and mov.periodo = par.per and mov.pagado_por = mb.id), 0),
    coalesce(sum(case when mov.pagado_por = mb.id then mov.valor * mov.porcentaje_pagador / 100
                      else mov.deuda_otro end)
             filter (where mov.tipo = 'gasto' and mov.periodo = par.per), 0),
    coalesce(sum(case when mov.pagado_por = mb.id then mov.deuda_otro else -mov.deuda_otro end)
             filter (where mov.periodo < par.per), 0),
    coalesce(sum(case when mov.pagado_por = mb.id then mov.deuda_otro else -mov.deuda_otro end)
             filter (where mov.periodo = par.per), 0),
    coalesce(sum(case when mov.pagado_por = mb.id then mov.deuda_otro else -mov.deuda_otro end), 0)
  from miembros mb
  cross join par
  left join mov on true
  where mb.hogar_id = mi_hogar()
  group by mb.id, mb.nombre
  order by mb.nombre
$$;

-- Presupuesto vs real por categoría para un mes.
-- "gastado" = gastos compartidos confirmados (valor total del hogar, no la parte de cada uno).
create or replace function presupuesto_vs_real(p_periodo date)
returns table (
  categoria_id     uuid,
  categoria        text,
  color            text,
  presupuesto      numeric,
  gastado          numeric,  -- gastos confirmados del mes
  pendiente        numeric,  -- recurrentes aún sin confirmar (referencia)
  diferencia       numeric,  -- presupuesto - gastado (negativo = se pasaron)
  porcentaje_usado numeric
)
language sql stable as $$
  with par as (select date_trunc('month', p_periodo::timestamp)::date as per),
  tot as (
    select m.categoria_id,
           sum(m.valor) filter (where m.estado = 'confirmado') as gastado,
           sum(m.valor) filter (where m.estado = 'pendiente')  as pendiente
      from movimientos m, par
     where m.hogar_id = mi_hogar() and m.tipo = 'gasto' and m.periodo = par.per
     group by m.categoria_id
  )
  select c.id, c.nombre, c.color,
         coalesce(p.valor, 0),
         coalesce(t.gastado, 0),
         coalesce(t.pendiente, 0),
         coalesce(p.valor, 0) - coalesce(t.gastado, 0),
         case when coalesce(p.valor, 0) > 0 then round(coalesce(t.gastado, 0) * 100 / p.valor, 1) end
    from categorias c
    cross join par
    left join presupuestos p on p.categoria_id = c.id and p.periodo = par.per
    left join tot t on t.categoria_id = c.id
   where c.hogar_id = mi_hogar()
     and (c.activa or p.valor is not null or t.gastado is not null or t.pendiente is not null)
   order by c.nombre
$$;

-- Copia el presupuesto de un mes a otro (sin sobrescribir lo que ya exista en destino).
create or replace function copiar_presupuesto(p_desde date, p_hasta date) returns int
language plpgsql as $$
declare v_count int;
begin
  insert into presupuestos (hogar_id, periodo, categoria_id, valor)
  select hogar_id, date_trunc('month', p_hasta::timestamp)::date, categoria_id, valor
    from presupuestos
   where hogar_id = mi_hogar()
     and periodo = date_trunc('month', p_desde::timestamp)::date
  on conflict (hogar_id, periodo, categoria_id) do nothing;
  get diagnostics v_count = row_count;
  return v_count;
end $$;
