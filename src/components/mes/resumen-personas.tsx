import type { FilaResumen } from "@/lib/datos-mes";
import { formatoCOP, formatoSaldo } from "@/lib/formato";
import { Seccion } from "./seccion";

/** Resumen del mes por persona, tal como lo devuelve resumen_mes. */
export function ResumenPersonas({ resumen }: { resumen: FilaResumen[] }) {
  return (
    <Seccion titulo="Resumen del mes">
      <div className="grid grid-cols-2 gap-3">
        {resumen.map((f) => (
          <div key={f.miembro_id} className="flex flex-col gap-2 rounded-2xl bg-white p-4 shadow-sm">
            <p className="font-semibold">{f.nombre}</p>
            <Dato etiqueta="Pagó" valor={formatoCOP(f.pagado_gastos)} />
            <Dato etiqueta="Le tocaba" valor={formatoCOP(f.parte_gastos)} />
            <Dato etiqueta="Saldo del mes" valor={formatoSaldo(f.saldo_mes)} signo={Number(f.saldo_mes)} />
            <Dato
              etiqueta="Saldo anterior"
              valor={formatoSaldo(f.saldo_anterior)}
              signo={Number(f.saldo_anterior)}
            />
          </div>
        ))}
      </div>
      <p className="text-xs text-slate-500">
        Saldo positivo: le deben a esa persona. Negativo: esa persona debe.
      </p>
    </Seccion>
  );
}

function Dato({ etiqueta, valor, signo }: { etiqueta: string; valor: string; signo?: number }) {
  const color =
    signo === undefined || Math.round(signo) === 0
      ? "text-slate-900"
      : signo > 0
        ? "text-emerald-700"
        : "text-rose-700";
  return (
    <div className="flex flex-col">
      <span className="text-xs text-slate-500">{etiqueta}</span>
      <span className={`font-medium tabular-nums ${color}`}>{valor}</span>
    </div>
  );
}
