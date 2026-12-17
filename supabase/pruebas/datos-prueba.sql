-- =====================================================================
-- Datos de PRUEBA para diciembre 2026 (para ver la pantalla del mes con datos).
-- Ejecutar en Supabase > SQL Editor. Después, BORRARLOS con limpiar-prueba.sql:
-- el saldo se arrastra mes a mes, así que si se quedan afectan enero 2027.
-- Se puede ejecutar varias veces: no duplica los datos.
--
-- Miembro A = el primero por nombre (orden alfabético); Miembro B = el segundo.
-- Resultado esperado (ejemplo de CLAUDE.md):
--   A paga servicios 300.000 y B paga mercado 200.000, ambos al 50%
--   → A queda +50.000, es decir, B le debe 50.000 a A.
-- =====================================================================

-- Dos gastos confirmados
insert into movimientos (hogar_id, tipo, fecha, descripcion, categoria_id, valor, pagado_por, porcentaje_pagador)
select h.id, 'gasto'::tipo_movimiento, date '2026-12-10', 'PRUEBA servicios',
       (select id from categorias where nombre = 'Servicios públicos' and hogar_id = h.id),
       300000, (select id from miembros where hogar_id = h.id order by nombre limit 1), 50
  from (select id from hogares limit 1) h
 where not exists (select 1 from movimientos where descripcion = 'PRUEBA servicios')
union all
select h.id, 'gasto'::tipo_movimiento, date '2026-12-12', 'PRUEBA mercado',
       (select id from categorias where nombre = 'Mercado' and hogar_id = h.id),
       200000, (select id from miembros where hogar_id = h.id order by nombre offset 1 limit 1), 50
  from (select id from hogares limit 1) h
 where not exists (select 1 from movimientos where descripcion = 'PRUEBA mercado');

-- Un gasto recurrente (aparece como "pendiente por confirmar" al abrir el mes)
insert into gastos_recurrentes (hogar_id, descripcion, categoria_id, valor_estimado, pagado_por_habitual, dia_vencimiento, desde)
select h.id, 'PRUEBA internet',
       (select id from categorias where nombre = 'Internet' and hogar_id = h.id),
       90000, (select id from miembros where hogar_id = h.id order by nombre limit 1), 20, date '2026-12-01'
  from (select id from hogares limit 1) h
 where not exists (select 1 from gastos_recurrentes where descripcion = 'PRUEBA internet');

-- Presupuesto de diciembre: Mercado 180.000 (se pasa → rojo), Servicios 350.000 (86% → amarillo),
-- Internet 100.000 y Aseo 150.000 (0% → verde)
insert into presupuestos (hogar_id, periodo, categoria_id, valor)
select h.id, date '2026-12-01', c.id, v.valor
  from (select id from hogares limit 1) h
  join categorias c on c.hogar_id = h.id
  join (values ('Mercado', 180000), ('Servicios públicos', 350000),
               ('Internet', 100000), ('Aseo y hogar', 150000)) v(nombre, valor)
    on v.nombre = c.nombre
on conflict (hogar_id, periodo, categoria_id) do nothing;
