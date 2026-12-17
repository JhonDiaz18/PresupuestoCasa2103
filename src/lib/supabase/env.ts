// Variables de Supabase. Se aceptan los dos nombres de llave que entrega Supabase:
// la "anon key" (NEXT_PUBLIC_SUPABASE_ANON_KEY) y la nueva "publishable key"
// (NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY). Los accesos deben ser literales
// (process.env.NOMBRE) para que Next.js los incluya en el código del navegador.
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  "";

export const supabaseConfigurado = Boolean(supabaseUrl && supabaseKey);

export function exigirConfigSupabase() {
  if (!supabaseConfigurado) {
    throw new Error(
      "Faltan las variables de Supabase. Revisa que .env.local tenga NEXT_PUBLIC_SUPABASE_URL y " +
        "NEXT_PUBLIC_SUPABASE_ANON_KEY (o NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) y reinicia `npm run dev`.",
    );
  }
  return { supabaseUrl, supabaseKey };
}
