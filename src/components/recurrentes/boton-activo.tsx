"use client";

import { useState, useTransition } from "react";
import { cambiarActivoRecurrente } from "@/app/(app)/recurrentes/acciones";
import { MensajeError } from "@/components/campos";

/** Desactivar (o volver a activar) un gasto recurrente. Nunca se borra. */
export function BotonActivoRecurrente({ id, activo }: { id: string; activo: boolean }) {
  const [error, setError] = useState<string>();
  const [pendiente, startTransition] = useTransition();

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        disabled={pendiente}
        onClick={() =>
          startTransition(async () => {
            setError(undefined);
            const r = await cambiarActivoRecurrente(id, !activo);
            if (r.error) setError(r.error);
          })
        }
        className={`h-11 rounded-2xl border bg-white font-semibold disabled:opacity-60 ${
          activo
            ? "border-rose-200 text-rose-700 active:bg-rose-50"
            : "border-teal-600 text-teal-700 active:bg-teal-50"
        }`}
      >
        {pendiente ? "Un momento…" : activo ? "Desactivar" : "Volver a activar"}
      </button>
      <p className="text-center text-xs text-slate-500">
        {activo
          ? "Al desactivarlo deja de aparecer en los meses nuevos. Lo ya registrado no cambia."
          : "Está desactivado: no aparece en los meses nuevos."}
      </p>
      <MensajeError error={error} />
    </div>
  );
}
