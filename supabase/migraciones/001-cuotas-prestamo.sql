-- =====================================================================
-- Migración 001: cuotas de préstamos
-- Para una base que ya tiene schema.sql aplicado. Se puede correr más de una vez.
-- No cambia ningún cálculo: las cuotas son abonos normales que nacen como
-- 'pendiente' (no cuentan) y bajan la deuda cuando se confirman.
-- =====================================================================

alter table movimientos
  add column if not exists prestamo_id uuid references movimientos(id) on delete cascade;

alter table movimientos drop constraint if exists chk_cuota_es_abono;
alter table movimientos
  add constraint chk_cuota_es_abono check (prestamo_id is null or tipo = 'abono');

create index if not exists ix_mov_prestamo
  on movimientos (prestamo_id) where prestamo_id is not null;
