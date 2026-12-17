"use client";

import { useState, useTransition } from "react";
import { saldarCuentas } from "@/app/(app)/acciones-mes";

/** Botón "Saldar cuentas" con un paso de confirmación. */
export function BotonSaldar({ periodo, descripcion }: { periodo: string; descripcion: string }) {
  const [confirmando, setConfirmando] = useState(false);
  const [error, setError] = useState<string>();
  const [pendiente, startTransition] = useTransition();

  if (!confirmando) {
    return (
      <button
        type="button"
        onClick={() => {
          setError(undefined);
          setConfirmando(true);
        }}
        className="h-11 rounded-xl bg-white/15 font-semibold text-white active:bg-white/25"
      >
        Saldar cuentas
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-white/10 p-3">
      <p className="text-sm">
        Se registrará un abono: <strong>{descripcion}</strong> El saldo quedará en $ 0.
      </p>
      {error && <p className="rounded-lg bg-white/90 p-2 text-sm text-rose-800">{error}</p>}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={pendiente}
          onClick={() => setConfirmando(false)}
          className="h-11 rounded-xl bg-white/15 font-medium active:bg-white/25"
        >
          Cancelar
        </button>
        <button
          type="button"
          disabled={pendiente}
          onClick={() =>
            startTransition(async () => {
              const r = await saldarCuentas(periodo);
              if (r.error) setError(r.error);
              else setConfirmando(false);
            })
          }
          className="h-11 rounded-xl bg-white font-semibold text-slate-900 active:bg-slate-100 disabled:opacity-60"
        >
          {pendiente ? "Guardando…" : "Confirmar"}
        </button>
      </div>
    </div>
  );
}
