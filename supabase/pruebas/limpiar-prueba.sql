-- =====================================================================
-- Borra los datos de PRUEBA de datos-prueba.sql y lo que se haya creado al probar
-- en diciembre 2026 (confirmaciones, "Saldar cuentas", etc.).
-- NO borra el saldo inicial: los préstamos con fecha 2026-12-31 se conservan.
-- =====================================================================

-- Movimientos de prueba (incluye los que generó el recurrente de prueba en cualquier mes)
delete from movimientos
 where descripcion like 'PRUEBA%'
    or recurrente_id in (select id from gastos_recurrentes where descripcion like 'PRUEBA%')
    or (fecha between date '2026-12-01' and date '2026-12-30');

-- El recurrente de prueba
delete from gastos_recurrentes where descripcion like 'PRUEBA%';

-- El presupuesto de diciembre 2026
delete from presupuestos where periodo = date '2026-12-01';

-- Comprobación: debe quedar vacío (salvo el saldo inicial del 31 de diciembre, si ya lo registraron)
select fecha, tipo, descripcion, valor from movimientos where fecha < date '2027-01-01' order by fecha;
