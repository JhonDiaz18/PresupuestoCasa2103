import { Suspense } from "react";
import { BotonNuevo } from "@/components/boton-nuevo";
import { Navegacion } from "@/components/navegacion";
import { getMiembroActual } from "@/lib/auth";
import { cerrarSesion } from "@/lib/acciones-sesion";

// Estructura de las pantallas con sesión: encabezado arriba y contenido centrado.
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur">
        <span className="font-semibold text-teal-800">Gastos de la Casa</span>
        <Suspense fallback={<span className="h-5 w-24 animate-pulse rounded bg-slate-200" />}>
          <Usuario />
        </Suspense>
      </header>
      <div className="flex-1 px-4 pt-4 pb-40">{children}</div>
      <Suspense>
        <BotonNuevo />
        <Navegacion />
      </Suspense>
    </div>
  );
}

async function Usuario() {
  const miembro = await getMiembroActual();
  return (
    <form action={cerrarSesion} className="flex items-center gap-3 text-sm">
      <span className="text-slate-600">{miembro?.nombre ?? "Sin vincular"}</span>
      <button type="submit" className="rounded-lg px-2 py-1 font-medium text-teal-700 active:bg-teal-50">
        Salir
      </button>
    </form>
  );
}
