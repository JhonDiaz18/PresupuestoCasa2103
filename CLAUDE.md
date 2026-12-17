# Control de Gastos de la Casa

App web para que dos compañeros de vivienda registren los gastos compartidos del hogar,
controlen el presupuesto mensual por categoría y sepan al final de cada mes **quién le debe a quién**.
Uso real desde **enero 2027**. Moneda: **COP**. Zona horaria: **America/Bogota**. Idioma de la interfaz: **español**.

## Stack

- **Next.js** (App Router) + **TypeScript** + **Tailwind CSS**
- **Supabase**: Postgres + Auth (magic link por correo) + RLS
- Cliente: `@supabase/ssr` (server components y server actions)
- Despliegue: **Vercel**
- Mobile-first e instalable como **PWA** (manifest + íconos), porque se usará sobre todo desde el celular

## Base de datos

El esquema está en `supabase/schema.sql` y los datos iniciales en `supabase/seed.sql`. **Ya está probado**: no cambies la lógica de cálculo sin actualizar este archivo y las pruebas.

Tablas: `hogares`, `miembros`, `categorias`, `gastos_recurrentes`, `movimientos`, `presupuestos`.

Funciones RPC (llamar con `supabase.rpc(...)`):

| Función | Uso |
|---|---|
| `resumen_mes(p_periodo date)` | Por miembro: pagado, parte que le tocaba, saldo anterior, saldo del mes y saldo acumulado |
| `presupuesto_vs_real(p_periodo date)` | Por categoría: presupuesto, gastado, pendiente, diferencia y % usado |
| `generar_recurrentes(p_periodo date)` | Crea los gastos recurrentes del mes como `pendiente`. Es idempotente, así que se llama al abrir cualquier mes |
| `copiar_presupuesto(p_desde, p_hasta)` | Copia el presupuesto de un mes a otro sin sobrescribir |

`periodo` siempre es el primer día del mes (`2027-01-01`).

## Reglas de negocio (importantes)

1. **Tipos de movimiento**
   - `gasto`: gasto compartido. Requiere categoría. `porcentaje_pagador` = parte que asume quien pagó (50 por defecto).
   - `prestamo`: uno le presta al otro. `porcentaje_pagador = 0`, así que el otro debe el 100%.
   - `abono`: uno le paga al otro para bajar la deuda. `porcentaje_pagador = 0`.
2. **Cálculo de deuda.** Por cada movimiento confirmado, el que NO pagó le debe al que pagó `valor × (100 − porcentaje_pagador) / 100`.
   Ejemplo: A paga servicios por 300.000 y B paga mercado por 200.000, ambos al 50%. A queda +150.000 − 100.000 = **+50.000**, es decir, **B le debe 50.000 a A**.
3. **Saldo acumulado.** El saldo se arrastra mes a mes y nunca se reinicia solo. El botón **"Saldar cuentas"** crea un `abono` por el valor exacto del saldo acumulado, pagado por quien debe, y así el saldo queda en 0.
4. **Saldo inicial.** Las deudas previas a enero 2027 se registran como `prestamo` con fecha `2026-12-31`.
5. **Gastos recurrentes.** Son plantillas (arriendo, internet, servicios) con valor estimado, día de vencimiento y quién paga habitualmente.
   - Al abrir un mes, llamar `generar_recurrentes(mes)`. Se crean como `pendiente` y **no cuentan** en saldos ni en "gastado".
   - El usuario los **confirma** ajustando el valor real y quién pagó, y pasan a `confirmado`.
   - Si un mes no aplica, se marcan como `omitido`. **Nunca se borran**, porque se volverían a generar.
6. **Cuotas de préstamos.** Al crear un `prestamo` se puede indicar un número de cuotas (2 a 60).
   - Cada cuota es un `prestamo` **confirmado** con la fecha de su mes, desde el mes del préstamo (mismo día, o el último del mes). Así, el saldo de cada mes solo suma la cuota de ese mes, no el préstamo completo, y "Saldar cuentas" solo salda lo que va.
   - Las cuotas 2..N tienen `prestamo_id` apuntando a la cuota 1, y la descripción es "Cuota 2 de 6 · …".
   - El valor se reparte en pesos enteros; lo que sobra va en la última cuota (`src/lib/cuotas.ts`).
   - Borrar la cuota 1 borra todas (`on delete cascade`); borrar otra cuota borra solo esa. Las cuotas siempre son `prestamo`.
7. **Presupuesto.** Valor por categoría y mes. "Gastado" es el valor total de los gastos del hogar (no la parte de cada uno).
8. Los cálculos viven en SQL. El frontend **no** recalcula saldos; solo muestra lo que devuelven las RPC.
9. Formato de dinero: `Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })`, que muestra `$ 50.000`.

## Pantallas del MVP

1. **Login**: correo y magic link. Solo entran los correos registrados en `miembros` (los registros públicos están desactivados en Supabase).
2. **Inicio / Mes actual** (con selector de mes ← →):
   - Tarjeta grande con el saldo acumulado en lenguaje natural: "**Amigo te debe $ 80.000**" o "Están a paz y salvo", más el botón **Saldar cuentas**.
   - Resumen del mes por persona: pagó, le tocaba, saldo del mes y saldo anterior.
   - **Pendientes por confirmar** (recurrentes), con confirmación rápida: valor, quién pagó y botón de confirmar u omitir.
   - Presupuesto vs gastado por categoría, con barras de progreso (verde < 80%, amarillo 80–100%, rojo > 100%).
   - Lista de movimientos del mes (editar y eliminar).
3. **Nuevo movimiento**: formulario rápido pensado para el celular. Selector de tipo (Gasto / Préstamo / Abono), valor con teclado numérico, descripción, categoría, quién pagó (por defecto, el usuario actual), fecha (hoy por defecto) y reparto (50/50 por defecto; editable solo para gastos). Se accede con un botón flotante "+" visible en todas las pantallas.
4. **Presupuesto del mes**: un valor por categoría y botón "Copiar del mes anterior".
5. **Gastos recurrentes**: crear, editar y desactivar.
6. **Categorías**: crear, editar color y desactivar (no borrar si tienen movimientos).

## Configuración inicial (una sola vez)

1. Crear un proyecto en Supabase y ejecutar en el SQL Editor, en este orden: `supabase/schema.sql`, `supabase/permisos.sql` y `supabase/seed.sql` (con los correos reales). Si la base ya existía, correr además las migraciones de `supabase/migraciones/` que falten, en orden.
2. En Authentication, desactivar "Allow new users to sign up" e invitar los dos correos.
3. Variables de entorno: `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` o `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (en `.env.local` y en Vercel).
4. En Supabase > Authentication > URL Configuration, agregar la URL de Vercel y `http://localhost:3000`.

## Convenciones

- Componentes de servidor por defecto; server actions para crear, editar y eliminar, con `revalidatePath`.
- Tipos generados con `supabase gen types typescript` en `src/types/database.ts`.
- Validación de formularios con `zod`.
- Textos de la UI en español; código, nombres de variables y commits en español o inglés, pero de forma consistente.
- Commits pequeños por funcionalidad.

## Fuera de alcance por ahora (mejoras futuras)

Alertas de presupuesto, fotos de recibos, recordatorios de vencimiento, gastos personales, exportar a Excel/PDF y gráficos históricos entre meses.
