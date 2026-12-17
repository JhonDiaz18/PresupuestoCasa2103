"use client";

import Link, { useLinkStatus } from "next/link";

type Props = {
  titulo: string;
  anterior: string;
  siguiente: string;
  /** Param del mes actual si se está viendo otro mes; null si ya es el actual. */
  irAHoy: string | null;
  /** Pantalla a la que llevan las flechas ("/" o "/presupuesto"). */
  ruta?: string;
};

export function SelectorMes({ titulo, anterior, siguiente, irAHoy, ruta = "/" }: Props) {
  return (
    <nav aria-label="Cambiar de mes" className="flex flex-col items-center gap-1">
      <div className="flex w-full items-center justify-between">
        <Link
          href={`${ruta}?mes=${anterior}`}
          aria-label="Mes anterior"
          className="flex size-11 items-center justify-center rounded-full text-2xl text-slate-600 active:bg-slate-200"
        >
          <Flecha>←</Flecha>
        </Link>
        <h1 className="text-xl font-semibold">{titulo}</h1>
        <Link
          href={`${ruta}?mes=${siguiente}`}
          aria-label="Mes siguiente"
          className="flex size-11 items-center justify-center rounded-full text-2xl text-slate-600 active:bg-slate-200"
        >
          <Flecha>→</Flecha>
        </Link>
      </div>
      {irAHoy && (
        <Link href={`${ruta}?mes=${irAHoy}`} className="text-sm font-medium text-teal-700">
          Ir al mes actual
        </Link>
      )}
    </nav>
  );
}

/** Muestra un indicador mientras carga el mes al que se navega. */
function Flecha({ children }: { children: React.ReactNode }) {
  const { pending } = useLinkStatus();
  return pending ? (
    <span className="size-5 animate-spin rounded-full border-2 border-slate-300 border-t-teal-700" />
  ) : (
    <span aria-hidden>{children}</span>
  );
}
