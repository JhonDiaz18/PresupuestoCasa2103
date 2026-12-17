import Link from "next/link";
import type { Miembro, MovimientoMes } from "@/lib/datos-mes";
import { fechaCorta, formatoCOP } from "@/lib/formato";
import { Seccion } from "./seccion";

const ETIQUETA_TIPO = {
  gasto: { texto: "Gasto", clase: "bg-slate-100 text-slate-700" },
  prestamo: { texto: "Préstamo", clase: "bg-violet-100 text-violet-800" },
  abono: { texto: "Abono", clase: "bg-sky-100 text-sky-800" },
} as const;

/** Movimientos confirmados del mes. Tocar uno abre su pantalla para editarlo o eliminarlo. */
export function ListaMovimientos({
  movimientos,
  miembros,
}: {
  movimientos: MovimientoMes[];
  miembros: Miembro[];
}) {
  const nombre = (id: string | null) => miembros.find((m) => m.id === id)?.nombre ?? "—";
  const otroDe = (id: string | null) => miembros.find((m) => m.id !== id)?.nombre ?? "—";

  return (
    <Seccion titulo="Movimientos del mes">
      {movimientos.length === 0 ? (
        <p className="rounded-2xl bg-white p-4 text-sm text-slate-600 shadow-sm">
          Todavía no hay movimientos confirmados en este mes. Usa el botón + para agregar uno.
        </p>
      ) : (
        <>
          <ul className="flex flex-col divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white px-4 shadow-sm">
            {movimientos.map((m) => {
              const etiqueta = ETIQUETA_TIPO[m.tipo];
              const pagador = nombre(m.pagado_por);
              const otro = otroDe(m.pagado_por);
              const porcentaje = Number(m.porcentaje_pagador);
              let detalle: string;
              if (m.tipo === "gasto") {
                detalle = `Pagó ${pagador}`;
                if (porcentaje !== 50) detalle += ` · asume ${porcentaje}%`;
              } else if (m.tipo === "prestamo") {
                detalle = `${pagador} le prestó a ${otro}`;
              } else {
                detalle = `${pagador} le abonó a ${otro}`;
              }

              return (
                <li key={m.id}>
                  <Link
                    href={`/movimientos/${m.id}`}
                    className="-mx-4 flex items-center justify-between gap-3 px-4 py-3 active:bg-slate-50"
                  >
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <p className="truncate font-medium">{m.descripcion}</p>
                      <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500">
                        <span>{fechaCorta(m.fecha)}</span>
                        {m.categoria ? (
                          <span className="flex items-center gap-1">
                            ·
                            <span
                              className="size-2 rounded-full"
                              style={{ backgroundColor: m.categoria.color }}
                            />
                            {m.categoria.nombre}
                          </span>
                        ) : (
                          <span className={`rounded px-1.5 py-px ${etiqueta.clase}`}>{etiqueta.texto}</span>
                        )}
                        <span>· {detalle}</span>
                      </p>
                    </div>
                    <span className="flex shrink-0 items-center gap-2">
                      <span className="font-semibold tabular-nums">{formatoCOP(m.valor)}</span>
                      <span aria-hidden className="text-slate-300">›</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className="text-center text-xs text-slate-500">
            Toca un movimiento para editarlo o eliminarlo.
          </p>
        </>
      )}
    </Seccion>
  );
}
