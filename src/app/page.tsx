import { Suspense } from "react";
import { getMiembroActual } from "@/lib/auth";
import { cerrarSesion } from "@/lib/acciones-sesion";

// Página temporal de la parte 2: confirma que el login funciona.
// Se reemplaza por la pantalla "Mes actual" en la parte 3.
export default function Home() {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-6">
      <h1 className="text-2xl font-semibold">Gastos de la Casa</h1>
      <Suspense fallback={<p className="text-slate-500">Cargando…</p>}>
        <Bienvenida />
      </Suspense>
    </main>
  );
}

async function Bienvenida() {
  const miembro = await getMiembroActual();

  return (
    <div className="flex flex-col gap-4">
      {miembro ? (
        <p className="rounded-xl bg-emerald-50 p-4 text-emerald-900">
          Hola, <strong>{miembro.nombre}</strong>. Iniciaste sesión correctamente.
        </p>
      ) : (
        <p className="rounded-xl bg-amber-50 p-4 text-amber-900">
          Iniciaste sesión, pero tu correo no está vinculado a ningún miembro de la casa.
          Revisa que el correo de la tabla <code>miembros</code> sea igual al de tu usuario.
        </p>
      )}
      <form action={cerrarSesion}>
        <button
          type="submit"
          className="h-11 w-full rounded-xl border border-slate-300 bg-white font-medium text-slate-700"
        >
          Cerrar sesión
        </button>
      </form>
    </div>
  );
}
