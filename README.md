# Gastos de la Casa

App web (PWA) para que dos compañeros de vivienda registren los gastos compartidos,
controlen el presupuesto mensual y sepan quién le debe a quién. Ver `CLAUDE.md` para las reglas de negocio.

## Requisitos

- Node.js 20 o superior
- Un proyecto de Supabase con `supabase/schema.sql`, `supabase/permisos.sql` y `supabase/seed.sql` ejecutados (si la base es anterior, también las migraciones de `supabase/migraciones/`)

## Puesta en marcha

```bash
npm install
cp .env.local.example .env.local   # y llena la URL y la llave pública
npm run dev                        # http://localhost:3000
```

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Compilación de producción |
| `npm run lint` | ESLint |
| `npm run typecheck` | Genera los tipos de rutas y revisa TypeScript |

## Estructura

- `src/proxy.ts`: refresca la sesión de Supabase en cada petición (en Next.js 16 el "middleware" se llama "proxy").
- `src/lib/supabase/`: clientes de Supabase para servidor, navegador y proxy.
- `src/types/database.ts`: tipos de la base de datos (regenerables con `npx supabase gen types typescript`).
- `supabase/`: esquema y datos iniciales.
