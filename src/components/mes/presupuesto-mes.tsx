import type { FilaPresupuesto } from "@/lib/datos-mes";
import { formatoCOP } from "@/lib/formato";
import { Seccion } from "./seccion";

/** Colores según el % usado: verde < 80, amarillo 80–100, rojo > 100. */
function colorBarra(porcentaje: number) {
  if (porcentaje > 100) return "bg-red-500";
  if (porcentaje >= 80) return "bg-amber-400";
  return "bg-emerald-500";
}

/** Presupuesto vs gastado por categoría, tal como lo devuelve presupuesto_vs_real. */
export function PresupuestoMes({ filas }: { filas: FilaPresupuesto[] }) {
  const visibles = filas.filter(
    (f) => Number(f.presupuesto) > 0 || Number(f.gastado) > 0 || Number(f.pendiente) > 0,
  );

  return (
    <Seccion titulo="Presupuesto vs gastado">
      {visibles.length === 0 ? (
        <p className="rounded-2xl bg-white p-4 text-sm text-slate-600 shadow-sm">
          Este mes todavía no tiene presupuesto ni gastos.
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-slate-100 rounded-2xl bg-white px-4 shadow-sm">
          {visibles.map((f) => {
            const presupuesto = Number(f.presupuesto);
            const porcentaje = f.porcentaje_usado === null ? null : Number(f.porcentaje_usado);
            return (
              <li key={f.categoria_id} className="flex flex-col gap-1.5 py-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 font-medium">
                    <span className="size-2.5 rounded-full" style={{ backgroundColor: f.color }} />
                    {f.categoria}
                  </span>
                  <span className="text-sm tabular-nums text-slate-600">
                    {formatoCOP(f.gastado)}
                    {presupuesto > 0 && <> / {formatoCOP(presupuesto)}</>}
                  </span>
                </div>
                {porcentaje !== null ? (
                  <div
                    className="h-2 overflow-hidden rounded-full bg-slate-100"
                    role="progressbar"
                    aria-valuenow={porcentaje}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${f.categoria}: ${porcentaje}% usado`}
                  >
                    <div
                      className={`h-full rounded-full ${colorBarra(porcentaje)}`}
                      style={{ width: `${Math.min(porcentaje, 100)}%` }}
                    />
                  </div>
                ) : (
                  <span className="text-xs text-slate-500">Sin presupuesto este mes</span>
                )}
                <div className="flex justify-between text-xs text-slate-500">
                  <span>{porcentaje !== null ? `${porcentaje}% usado` : ""}</span>
                  <span>
                    {Number(f.pendiente) > 0 && `${formatoCOP(f.pendiente)} pendiente · `}
                    {presupuesto > 0 &&
                      (Number(f.diferencia) >= 0
                        ? `Quedan ${formatoCOP(f.diferencia)}`
                        : `Se pasaron ${formatoCOP(Math.abs(Number(f.diferencia)))}`)}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Seccion>
  );
}
