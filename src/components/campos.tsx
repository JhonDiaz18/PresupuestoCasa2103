"use client";

// Piezas de formulario compartidas por movimientos, recurrentes, presupuesto y categorías.

export const claseCampo =
  "h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-base outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20";

const claseOpcion = (activa: boolean) =>
  `rounded-xl border font-semibold transition ${
    activa ? "border-teal-600 bg-teal-50 text-teal-800" : "border-slate-300 bg-white text-slate-700"
  }`;

/** Etiqueta + campo. */
export function Campo({
  etiqueta,
  htmlFor,
  children,
}: {
  etiqueta: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium text-slate-700">
        {etiqueta}
      </label>
      {children}
    </div>
  );
}

/** Botones para elegir un miembro de la casa (quién pagó, quién prestó…). */
export function SelectorMiembro({
  etiqueta,
  miembros,
  valor,
  onCambio,
  miembroActualId,
  children,
}: {
  etiqueta: string;
  miembros: { id: string; nombre: string }[];
  valor: string;
  onCambio: (id: string) => void;
  miembroActualId: string;
  /** Texto de ayuda debajo de los botones. */
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium text-slate-700">{etiqueta}</span>
      <div className="grid grid-cols-2 gap-2">
        {miembros.map((m) => (
          <button
            key={m.id}
            type="button"
            aria-pressed={valor === m.id}
            onClick={() => onCambio(m.id)}
            className={`h-11 text-sm ${claseOpcion(valor === m.id)}`}
          >
            {m.nombre}
            {m.id === miembroActualId ? " (tú)" : ""}
          </button>
        ))}
      </div>
      {children}
    </div>
  );
}

const REPARTOS = [
  { valor: "50", texto: "Mitad y mitad" },
  { valor: "100", texto: "Todo quien pagó" },
  { valor: "0", texto: "Todo el otro" },
];

/**
 * Reparto de un gasto: porcentaje que asume quien pagó (50 = mitad y mitad).
 * Envía el campo "porcentaje_pagador".
 */
export function SelectorReparto({
  porcentaje,
  onCambio,
  pagador,
  otro,
}: {
  porcentaje: string;
  onCambio: (valor: string) => void;
  pagador: string;
  otro: string;
}) {
  const esPredefinido = REPARTOS.some((r) => r.valor === porcentaje);
  const numero = Number(porcentaje.replace(",", "."));
  const valido = porcentaje !== "" && numero >= 0 && numero <= 100;

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium text-slate-700">Reparto</span>
      <div className="grid grid-cols-3 gap-2">
        {REPARTOS.map((r) => (
          <button
            key={r.valor}
            type="button"
            aria-pressed={porcentaje === r.valor}
            onClick={() => onCambio(r.valor)}
            className={`min-h-11 px-1 text-xs ${claseOpcion(porcentaje === r.valor)}`}
          >
            {r.texto}
          </button>
        ))}
      </div>
      <label className="flex items-center gap-2 text-sm text-slate-600">
        {esPredefinido ? "O escribe otro:" : "Personalizado:"}
        <span className="relative">
          <input
            name="porcentaje_pagador"
            type="text"
            inputMode="decimal"
            value={porcentaje}
            onChange={(e) => onCambio(e.target.value.replace(/[^\d.,]/g, "").slice(0, 6))}
            required
            aria-label="Porcentaje que asume quien pagó"
            className="h-9 w-20 rounded-lg border border-slate-300 bg-white pr-6 pl-2 text-right tabular-nums outline-none focus:border-teal-600"
          />
          <span className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 text-slate-500">
            %
          </span>
        </span>
      </label>
      <p className="text-sm text-slate-500">
        {valido
          ? `${pagador} asume ${formatoPct(numero)} y ${otro} asume ${formatoPct(100 - numero)}.`
          : "Escribe un porcentaje entre 0 y 100."}
      </p>
    </div>
  );
}

function formatoPct(n: number) {
  return `${Math.round(n * 100) / 100}%`.replace(".", ",");
}

/** Mensaje de error de un formulario. */
export function MensajeError({ error }: { error?: string }) {
  if (!error) return null;
  return (
    <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">
      {error}
    </p>
  );
}

/** Botón principal de guardar. */
export function BotonGuardar({ guardando, texto = "Guardar" }: { guardando: boolean; texto?: string }) {
  return (
    <button
      type="submit"
      disabled={guardando}
      className="h-12 rounded-2xl bg-teal-700 text-base font-semibold text-white shadow-sm active:bg-teal-800 disabled:opacity-60"
    >
      {guardando ? "Guardando…" : texto}
    </button>
  );
}
