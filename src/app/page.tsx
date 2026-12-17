import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";

// Página temporal de la parte 1: confirma que la app se conecta a Supabase.
// Se reemplaza por la pantalla "Mes actual" en la parte 3.
export default function Home() {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-6">
      <h1 className="text-2xl font-semibold">Gastos de la Casa</h1>
      <p className="text-slate-600">Configuración base lista.</p>
      <Suspense fallback={<p className="text-slate-500">Revisando conexión…</p>}>
        <EstadoConexion />
      </Suspense>
    </main>
  );
}

async function EstadoConexion() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return (
      <p className="rounded-lg bg-amber-100 p-3 text-amber-900">
        Faltan las variables de entorno. Copia <code>.env.local.example</code> como{" "}
        <code>.env.local</code> y llena los valores.
      </p>
    );
  }

  const supabase = await createClient();
  // Sin sesión, RLS no deja ver filas, pero la consulta sí debe responder sin error
  // (si la URL o la llave están mal, aquí sale el error).
  const { error } = await supabase.from("categorias").select("id").limit(1);

  return error ? (
    <p className="rounded-lg bg-red-100 p-3 text-red-900">
      No se pudo conectar con Supabase: {error.message}
    </p>
  ) : (
    <p className="rounded-lg bg-emerald-100 p-3 text-emerald-900">
      Conexión con Supabase correcta.
    </p>
  );
}
