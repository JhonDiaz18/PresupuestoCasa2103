"use client";

import { useActionState, useTransition } from "react";
import {
  resolverPendiente,
  restaurarOmitido,
  type ResultadoAccion,
} from "@/app/(app)/acciones-mes";
import { InputDinero } from "@/components/input-dinero";
import type { Miembro, MovimientoMes } from "@/lib/datos-mes";
import { fechaCorta, formatoCOP } from "@/lib/formato";

type Props = {
  pendientes: MovimientoMes[];
  omitidos: MovimientoMes[];
  miembros: Miembro[];
  miembroActualId: string;
};

/** Recurrentes y cuotas de préstamos del mes por confirmar (valor real y quién pagó) u omitir. */
export function Pendientes({ pendientes, omitidos, miembros, miembroActualId }: Props) {
  if (pendientes.length === 0 && omitidos.length === 0) return null;

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">
        Pendientes por confirmar{" "}
        {pendientes.length > 0 && (
          <span className="ml-1 rounded-full bg-amber-100 px-2 py-0.5 text-sm text-amber-800">
            {pendientes.length}
          </span>
        )}
      </h2>
      {pendientes.length === 0 ? (
        <p className="rounded-2xl bg-white p-4 text-sm text-slate-600 shadow-sm">
          Todo lo pendiente de este mes está al día.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {pendientes.map((p) => (
            <FilaPendiente
              key={p.id}
              pendiente={p}
              miembros={miembros}
              miembroActualId={miembroActualId}
            />
          ))}
        </ul>
      )}
      {omitidos.length > 0 && (
        <ul className="flex flex-col gap-1 text-sm text-slate-500">
          {omitidos.map((o) => (
            <FilaOmitido key={o.id} omitido={o} />
          ))}
        </ul>
      )}
    </section>
  );
}

function FilaPendiente({
  pendiente,
  miembros,
  miembroActualId,
}: {
  pendiente: MovimientoMes;
  miembros: Miembro[];
  miembroActualId: string;
}) {
  const [estado, accion, guardando] = useActionState<ResultadoAccion, FormData>(
    resolverPendiente,
    {},
  );

  return (
    <li className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
      <form action={accion} className="flex flex-col gap-3">
        <input type="hidden" name="id" value={pendiente.id} />
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-semibold">{pendiente.descripcion}</p>
            <p className="text-xs text-slate-600">
              {pendiente.prestamo_id
                ? `Cuota de préstamo · vence ${fechaCorta(pendiente.fecha)} · ${formatoCOP(pendiente.valor)}`
                : `${pendiente.categoria?.nombre ?? "Recurrente"} · vence ${fechaCorta(pendiente.fecha)} · estimado ${formatoCOP(pendiente.valor)}`}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-slate-600">Valor real</span>
            <InputDinero name="valor" defaultValue={pendiente.valor} required />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-slate-600">¿Quién pagó?</span>
            <select
              name="pagado_por"
              defaultValue={pendiente.pagado_por ?? miembroActualId}
              className="h-11 rounded-xl border border-slate-300 bg-white px-3 text-base"
            >
              {miembros.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nombre}
                </option>
              ))}
            </select>
          </label>
        </div>
        {estado.error && (
          <p role="alert" className="rounded-lg bg-red-50 p-2 text-sm text-red-800">
            {estado.error}
          </p>
        )}
        <div className="grid grid-cols-[1fr_2fr] gap-2">
          <button
            type="submit"
            name="accion"
            value="omitir"
            disabled={guardando}
            className="h-11 rounded-xl border border-slate-300 bg-white font-medium text-slate-700 disabled:opacity-60"
          >
            Omitir
          </button>
          <button
            type="submit"
            name="accion"
            value="confirmar"
            disabled={guardando}
            className="h-11 rounded-xl bg-teal-700 font-semibold text-white active:bg-teal-800 disabled:opacity-60"
          >
            {guardando ? "Guardando…" : "Confirmar"}
          </button>
        </div>
      </form>
    </li>
  );
}

function FilaOmitido({ omitido }: { omitido: MovimientoMes }) {
  const [pendiente, startTransition] = useTransition();
  return (
    <li className="flex items-center justify-between gap-2 px-1">
      <span>
        <span className="line-through">{omitido.descripcion}</span> · omitido este mes
      </span>
      <button
        type="button"
        disabled={pendiente}
        onClick={() => startTransition(async () => void (await restaurarOmitido(omitido.id)))}
        className="shrink-0 rounded-lg px-2 py-1 font-medium text-teal-700 active:bg-teal-50 disabled:opacity-60"
      >
        {pendiente ? "…" : "Deshacer"}
      </button>
    </li>
  );
}
