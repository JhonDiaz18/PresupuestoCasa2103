"use client";

import { useState, useTransition } from "react";
import { eliminarMovimiento } from "@/app/(app)/movimientos/acciones";

/** Eliminar un movimiento, con un paso de confirmación. */
export function BotonEliminar({
  id,
  esRecurrente,
  cuotas,
}: {
  id: string;
  esRecurrente: boolean;
  /** Si es un préstamo con cuotas: se borran con él. */
  cuotas?: { total: number; confirmadas: number };
}) {
  const [confirmando, setConfirmando] = useState(false);
  const [error, setError] = useState<string>();
  const [pendiente, startTransition] = useTransition();
  const texto = esRecurrente ? "Omitir este mes" : "Eliminar movimiento";

  if (!confirmando) {
    return (
      <button
        type="button"
        onClick={() => {
          setError(undefined);
          setConfirmando(true);
        }}
        className="h-11 rounded-2xl border border-rose-200 bg-white font-semibold text-rose-700 active:bg-rose-50"
      >
        {texto}
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4">
      <p className="text-sm text-rose-900">
        {esRecurrente
          ? "Este gasto viene de un recurrente, así que no se borra: queda como omitido este mes y deja de contar en los saldos. Puedes deshacerlo desde la pantalla del mes."
          : cuotas
            ? `¿Seguro? Se borran el préstamo y sus ${cuotas.total} cuotas${
                cuotas.confirmadas > 0
                  ? ` (incluidas las ${cuotas.confirmadas} ya pagadas, que dejan de contar)`
                  : ""
              }. Los saldos se recalculan. No se puede deshacer.`
            : "¿Seguro? El movimiento se borra y los saldos se recalculan. No se puede deshacer."}
      </p>
      {error && <p className="text-sm font-medium text-rose-800">{error}</p>}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={pendiente}
          onClick={() => setConfirmando(false)}
          className="h-11 rounded-xl border border-slate-300 bg-white font-medium text-slate-700"
        >
          Cancelar
        </button>
        <button
          type="button"
          disabled={pendiente}
          onClick={() =>
            startTransition(async () => {
              const r = await eliminarMovimiento(id);
              if (r?.error) setError(r.error);
            })
          }
          className="h-11 rounded-xl bg-rose-700 font-semibold text-white active:bg-rose-800 disabled:opacity-60"
        >
          {pendiente ? "Un momento…" : esRecurrente ? "Sí, omitir" : "Sí, eliminar"}
        </button>
      </div>
    </div>
  );
}
