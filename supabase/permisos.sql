-- =====================================================================
-- Permisos para la API de Supabase — ejecutar UNA vez después de schema.sql
--
-- Los proyectos nuevos de Supabase pueden crearse sin dar permisos automáticos
-- sobre las tablas a los roles de la API. Sin esto, la app recibe
-- "permission denied for table ...".
--
-- Solo se da acceso al rol "authenticated" (usuarios con sesión iniciada).
-- El rol "anon" (sin sesión) no recibe nada. Igual, RLS (en schema.sql) sigue
-- limitando cada fila al hogar del usuario. Este archivo no cambia ninguna lógica.
-- Se puede ejecutar varias veces sin problema.
-- =====================================================================

grant usage on schema public to authenticated;

-- Solo lectura: hogares y miembros se administran desde el SQL Editor
grant select on hogares, miembros to authenticated;

-- Lectura y escritura (RLS limita al hogar del usuario)
grant select, insert, update, delete
  on categorias, gastos_recurrentes, movimientos, presupuestos
  to authenticated;

-- Funciones que usa la app (y las auxiliares que usan los valores por defecto y RLS)
grant execute on function
  mi_hogar(),
  mi_miembro(),
  generar_recurrentes(date),
  resumen_mes(date),
  presupuesto_vs_real(date),
  copiar_presupuesto(date, date)
  to authenticated;
