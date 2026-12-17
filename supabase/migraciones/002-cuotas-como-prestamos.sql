-- =====================================================================
-- Migración 002: cada cuota de un préstamo es un préstamo de su mes
-- Antes (001) las cuotas eran abonos pendientes y el préstamo contaba completo.
-- Ahora cada cuota es un 'prestamo' confirmado con la fecha de su mes: el saldo
-- de cada mes solo suma la cuota de ese mes. Las cuotas 2..N apuntan a la cuota 1.
-- No cambia ningún cálculo. Requiere la migración 001. Se puede correr más de una vez.
--
-- Antes de correrla, elimina desde la app los préstamos en cuotas creados con la
-- versión anterior (si quedan, este script falla al crear la regla nueva).
-- =====================================================================

alter table movimientos drop constraint if exists chk_cuota_es_abono;
alter table movimientos drop constraint if exists chk_cuota_es_prestamo;
alter table movimientos
  add constraint chk_cuota_es_prestamo check (prestamo_id is null or tipo = 'prestamo');

notify pgrst, 'reload schema';
