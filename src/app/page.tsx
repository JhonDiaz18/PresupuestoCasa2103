import { Suspense } from "react";
import { supabaseConfigurado } from "@/lib/supabase/env";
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
  if (!supabaseConfigurado) {
    return (
      <p className="rounded-lg bg-amber-100 p-3 text-amber-900">
        Faltan las variables de entorno. Copia <code>.env.local.example</code> como{" "}
        <code>.env.local</code> y llena los valores.
      </p>
    );
  }

  const supabase = await createClient();
  // Sin sesión no se ve ningún dato (ni filas por RLS ni permisos para "anon"),
  // pero si la base responde, la URL y la llave están bien. El código 42501
  // ("permission denied") también prueba que hubo respuesta de la base.
  const { error } = await supabase.from("categorias").select("id").limit(1);
  const conectado = !error || error.code === "42501";

  return !conectado ? (
    <p className="rounded-lg bg-red-100 p-3 text-red-900">
      No se pudo conectar con Supabase: {error?.message}
    </p>
  ) : (
    <p className="rounded-lg bg-emerald-100 p-3 text-emerald-900">
      Conexión con Supabase correcta.
    </p>
  );
}
