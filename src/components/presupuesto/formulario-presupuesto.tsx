"use client";

import { useState, useTransition } from "react";
import {
  copiarMesAnterior,
  guardarPresupuesto,
  type ResultadoPresupuesto,
} from "@/app/(app)/presupuesto/acciones";
import { BotonGuardar, MensajeError } from "@/components/campos";
import { InputDinero } from "@/components/input-dinero";
import { formatoCOP } from "@/lib/formato";

export type FilaFormularioPresupuesto = {
  id: string;
  nombre: string;
  color: string;
  activa: boolean;
  valor: number;
  gastado: number;
};

type Props = {
  periodo: string;
  filas: FilaFormularioPresupuesto[];
  /** "noviembre 2026" */
  mesAnterior: string;
  /** Cambia cuando cambian los datos del servidor: los campos se vuelven a armar. */
  firma: string;
};

/** Un valor por categoría para el mes, más "Copiar del mes anterior". */
export function FormularioPresupuesto({ periodo, filas, mesAnterior, firma }: Props) {
  const [resultado, setResultado] = useState<ResultadoPresupuesto>({});
  const [guardando, startGuardar] = useTransition();
  const [copiando, startCopiar] = useTransition();

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setResultado({});
    const formData = new FormData(e.currentTarget);
    startGuardar(async () => setResultado(await guardarPresupuesto(formData)));
  }

  function copiar() {
    setResultado({});
    startCopiar(async () => setResultado(await copiarMesAnterior(periodo)));
  }

  return (
    <div className="flex flex-col gap-4">
      <button
        type="button"
        onClick={copiar}
        disabled={copiando}
        className="h-11 rounded-2xl border border-teal-600 bg-white font-semibold text-teal-700 active:bg-teal-50 disabled:opacity-60"
      >
        {copiando ? "Copiando…" : `Copiar de ${mesAnterior}`}
      </button>
      <p className="-mt-2 text-center text-xs text-slate-500">
        Solo llena las categorías que aquí están vacías; no cambia las que ya tienen valor.
      </p>

      {resultado.ok && (
        <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
          {resultado.ok}
        </p>
      )}
      <MensajeError error={resultado.error} />

      {filas.length === 0 ? (
        <p className="rounded-2xl bg-white p-4 text-sm text-slate-600 shadow-sm">
          No hay categorías activas. Créalas en la pantalla Categorías.
        </p>
      ) : (
        <form onSubmit={enviar} className="flex flex-col gap-4">
          <input type="hidden" name="periodo" value={periodo} />
          <Campos key={firma} filas={filas} />
          <BotonGuardar guardando={guardando} texto="Guardar presupuesto" />
        </form>
      )}
    </div>
  );
}

/** Los valores por categoría y el total. */
function Campos({ filas }: { filas: FilaFormularioPresupuesto[] }) {
  const [valores, setValores] = useState<Record<string, number>>(() =>
    Object.fromEntries(filas.map((f) => [f.id, Math.round(f.valor)])),
  );
  const total = Object.values(valores).reduce((a, b) => a + b, 0);

  return (
    <>
      <ul className="flex flex-col divide-y divide-slate-100 rounded-2xl bg-white px-4 shadow-sm">
        {filas.map((f) => (
          <li key={f.id} className="flex items-center justify-between gap-3 py-3">
            <label htmlFor={`valor_${f.id}`} className="flex min-w-0 flex-col gap-0.5">
              <span className="flex items-center gap-2 font-medium">
                <span
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: f.color }}
                />
                <span className="truncate">{f.nombre}</span>
              </span>
              <span className="text-xs text-slate-500">
                {f.activa ? "" : "Desactivada · "}Gastado {formatoCOP(f.gastado)}
              </span>
            </label>
            <InputDinero
              id={`valor_${f.id}`}
              name={`valor_${f.id}`}
              defaultValue={f.valor}
              onCambio={(d) => setValores((v) => ({ ...v, [f.id]: Number(d || 0) }))}
              className="w-36 shrink-0"
            />
          </li>
        ))}
      </ul>
      <p className="flex items-center justify-between px-1 text-sm">
        <span className="text-slate-600">Total presupuestado</span>
        <span className="font-semibold tabular-nums">{formatoCOP(total)}</span>
      </p>
      <p className="-mt-2 px-1 text-xs text-slate-500">
        Deja en blanco o en 0 las categorías sin presupuesto este mes.
      </p>
    </>
  );
}
