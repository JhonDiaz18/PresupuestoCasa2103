"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const SECCIONES = [
  {
    href: "/",
    texto: "Mes",
    activa: (r: string) => r === "/" || r.startsWith("/movimientos"),
    icono: "M4 5h16v15H4zM4 9h16M9 3v4M15 3v4",
  },
  {
    href: "/presupuesto",
    texto: "Presupuesto",
    activa: (r: string) => r.startsWith("/presupuesto"),
    icono: "M4 19V9m6 10V5m6 14v-7m4 7H2",
  },
  {
    href: "/recurrentes",
    texto: "Recurrentes",
    activa: (r: string) => r.startsWith("/recurrentes"),
    icono: "M20 12a8 8 0 0 1-14 5.3M4 12a8 8 0 0 1 14-5.3M18 3v4h-4M6 21v-4h4",
  },
  {
    href: "/categorias",
    texto: "Categorías",
    activa: (r: string) => r.startsWith("/categorias"),
    icono: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  },
];

/** Menú inferior para moverse entre las pantallas. */
export function Navegacion() {
  const ruta = usePathname();
  return (
    <nav
      aria-label="Secciones"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-4">
        {SECCIONES.map((s) => {
          const activa = s.activa(ruta);
          return (
            <li key={s.href}>
              <Link
                href={s.href}
                aria-current={activa ? "page" : undefined}
                className={`flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium ${
                  activa ? "text-teal-700" : "text-slate-500"
                }`}
              >
                <svg
                  viewBox="0 0 24 24"
                  className="size-6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={activa ? 2.2 : 1.8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                >
                  <path d={s.icono} />
                </svg>
                {s.texto}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
