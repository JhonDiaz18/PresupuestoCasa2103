"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Botón flotante "+" para registrar un movimiento. Se oculta dentro del formulario. */
export function BotonNuevo() {
  const ruta = usePathname();
  if (ruta.startsWith("/movimientos")) return null;

  return (
    <Link
      href="/movimientos/nuevo"
      aria-label="Nuevo movimiento"
      className="fixed right-[max(1rem,calc(50vw-16rem+1rem))] bottom-[max(1.5rem,env(safe-area-inset-bottom))] z-20 flex size-14 items-center justify-center rounded-full bg-teal-700 text-3xl leading-none text-white shadow-lg shadow-teal-900/30 active:scale-95 active:bg-teal-800"
    >
      +
    </Link>
  );
}
