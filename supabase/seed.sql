-- =====================================================================
-- Datos iniciales — ejecutar UNA vez después de schema.sql
-- 1) Cambia los nombres y correos de abajo por los reales.
-- 2) Luego, en Supabase > Authentication > Users > "Invite user",
--    invita esos mismos dos correos. Al aceptar, quedan vinculados solos.
-- =====================================================================

with h as (
  insert into hogares (nombre) values ('Casa') returning id
),
m as (
  insert into miembros (hogar_id, nombre, email)
  select h.id, x.nombre, x.email
    from h, (values
      ('Alejandro', 'CORREO_ALEJANDRO@ejemplo.com'),
      ('Amigo',     'CORREO_AMIGO@ejemplo.com')
    ) as x(nombre, email)
  returning hogar_id
)
insert into categorias (hogar_id, nombre, color)
select distinct m.hogar_id, c.nombre, c.color
  from m, (values
    ('Arriendo',            '#6366f1'),
    ('Servicios públicos',  '#f59e0b'),
    ('Internet',            '#06b6d4'),
    ('Mercado',             '#22c55e'),
    ('Aseo y hogar',        '#a855f7'),
    ('Otros',               '#64748b')
  ) as c(nombre, color);

-- ---------------------------------------------------------------------
-- Deudas que ya existen antes de enero 2027 (saldo inicial)
-- Regístrenlas desde la app como "Préstamo" con fecha 2026-12-31,
-- o descomenten y ajusten esto (quien_presto = a quien le deben):
-- ---------------------------------------------------------------------
-- insert into movimientos (hogar_id, tipo, fecha, descripcion, valor, pagado_por, porcentaje_pagador)
-- select hogar_id, 'prestamo', '2026-12-31', 'Saldo inicial (deudas anteriores)', 150000, id, 0
--   from miembros where nombre = 'Alejandro';
