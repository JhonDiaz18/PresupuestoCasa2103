"use client";

import { useState, useTransition } from "react";
import { guardarMovimiento } from "@/app/(app)/movimientos/acciones";
import { InputDinero } from "@/components/input-dinero";
import type { Miembro } from "@/lib/datos-mes";
import { periodoDe, ultimoDiaDelMes } from "@/lib/fechas";
import { formatoCOP, nombreMes } from "@/lib/formato";
import { MAX_CUOTAS, planDeCuotas } from "@/lib/cuotas";
import type { CategoriaOpcion, MovimientoEditable, ResumenCuotas } from "@/lib/datos-movimiento";

type Tipo = "gasto" | "prestamo" | "abono";

const TIPOS: { valor: Tipo; texto: string }[] = [
  { valor: "gasto", texto: "Gasto" },
  { valor: "prestamo", texto: "Préstamo" },
  { valor: "abono", texto: "Abono" },
];

const REPARTOS = [
  { valor: "50", texto: "Mitad y mitad" },
  { valor: "100", texto: "Todo quien pagó" },
  { valor: "0", texto: "Todo el otro" },
];

type Props = {
  miembros: Miembro[];
  categorias: CategoriaOpcion[];
  miembroActualId: string;
  hoy: string;
  /** Si viene, se edita ese movimiento. */
  movimiento?: MovimientoEditable;
  /** Si el movimiento editado es la cuota 1 de un préstamo en cuotas. */
  cuotasDelPrestamo?: ResumenCuotas;
};

const claseCampo =
  "h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-base outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20";

/** Formulario de Gasto / Préstamo / Abono, pensado para el celular. */
export function FormularioMovimiento({
  miembros,
  categorias,
  miembroActualId,
  hoy,
  movimiento,
  cuotasDelPrestamo,
}: Props) {
  const esRecurrente = Boolean(movimiento?.recurrente_id);
  const esCuota = Boolean(movimiento?.prestamo_id);
  const tieneCuotas = (cuotasDelPrestamo?.total ?? 0) > 0;
  const tipoBloqueado = esRecurrente || esCuota || tieneCuotas;
  const [tipo, setTipo] = useState<Tipo>(movimiento?.tipo ?? "gasto");
  const [pagadoPor, setPagadoPor] = useState(movimiento?.pagado_por ?? miembroActualId);
  const [categoriaId, setCategoriaId] = useState(movimiento?.categoria_id ?? "");
  const [porcentaje, setPorcentaje] = useState(
    movimiento && movimiento.tipo === "gasto"
      ? String(Number(movimiento.porcentaje_pagador))
      : "50",
  );
  const [descripcion, setDescripcion] = useState(movimiento?.descripcion ?? "");
  const [fecha, setFecha] = useState(movimiento?.fecha ?? hoy);
  const [notas, setNotas] = useState(movimiento?.notas ?? "");
  const [valorDigitos, setValorDigitos] = useState(
    movimiento ? String(Math.round(Number(movimiento.valor))) : "",
  );
  const [enCuotas, setEnCuotas] = useState(false);
  const [numCuotas, setNumCuotas] = useState("");
  const [error, setError] = useState<string>();
  const [guardando, startTransition] = useTransition();

  const nombre = (id: string) => miembros.find((m) => m.id === id)?.nombre ?? "—";
  const otro = miembros.find((m) => m.id !== pagadoPor)?.nombre ?? "el otro";
  const pagador = nombre(pagadoPor);

  // Activas, más la que ya tenía el movimiento aunque se haya desactivado.
  const opcionesCategoria = categorias.filter((c) => c.activa || c.id === movimiento?.categoria_id);

  // Un recurrente debe quedarse en su mes.
  const limitesFecha = esRecurrente && movimiento
    ? { min: periodoDe(movimiento.fecha), max: ultimoDiaDelMes(periodoDe(movimiento.fecha)) }
    : {};

  const esReparto = REPARTOS.some((r) => r.valor === porcentaje);
  const numPorcentaje = Number(porcentaje.replace(",", "."));
  const porcentajeValido = porcentaje !== "" && numPorcentaje >= 0 && numPorcentaje <= 100;

  const etiquetaPagador =
    tipo === "gasto" ? "¿Quién pagó?" : tipo === "prestamo" ? "¿Quién prestó?" : "¿Quién abonó?";

  // Las cuotas solo se eligen al crear un préstamo.
  const pideCuotas = tipo === "prestamo" && !movimiento && enCuotas;
  const n = Number(numCuotas);
  const cuotasValidas = Number.isInteger(n) && n >= 2 && n <= MAX_CUOTAS;
  const plan = pideCuotas && cuotasValidas ? planDeCuotas(Number(valorDigitos), n, fecha) : [];

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(undefined);
    if (pideCuotas && !cuotasValidas) {
      setError(`Escribe un número de cuotas entre 2 y ${MAX_CUOTAS}.`);
      return;
    }
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const r = await guardarMovimiento(formData);
      if (r?.error) setError(r.error);
    });
  }

  return (
    <form onSubmit={enviar} className="flex flex-col gap-5">
      {movimiento && <input type="hidden" name="id" value={movimiento.id} />}
      <input type="hidden" name="tipo" value={tipo} />
      <input type="hidden" name="pagado_por" value={pagadoPor} />

      {/* Tipo */}
      <fieldset disabled={tipoBloqueado} className="flex flex-col gap-2">
        <legend className="sr-only">Tipo de movimiento</legend>
        <div className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-200/70 p-1">
          {TIPOS.map((t) => (
            <button
              key={t.valor}
              type="button"
              aria-pressed={tipo === t.valor}
              onClick={() => setTipo(t.valor)}
              className={`h-10 rounded-xl text-sm font-semibold transition ${
                tipo === t.valor ? "bg-white text-teal-800 shadow-sm" : "text-slate-600"
              } disabled:opacity-60`}
            >
              {t.texto}
            </button>
          ))}
        </div>
        <p className="text-sm text-slate-500">
          {tipo === "gasto" && "Un gasto de la casa que se reparte entre los dos."}
          {tipo === "prestamo" && "Uno le presta plata al otro. El otro debe el 100%."}
          {tipo === "abono" && "Uno le paga al otro para bajar lo que le debe."}
          {esRecurrente && " Viene de un gasto recurrente, así que siempre es un gasto."}
          {(esCuota || tieneCuotas) && " Es una cuota de un préstamo, así que siempre es un préstamo."}
        </p>
      </fieldset>

      {/* Valor */}
      <Campo etiqueta="Valor" htmlFor="valor">
        <InputDinero
          id="valor"
          name="valor"
          required
          autoFocus={!movimiento}
          defaultValue={movimiento?.valor}
          onCambio={setValorDigitos}
        />
      </Campo>

      {/* Descripción */}
      <Campo etiqueta={tipo === "gasto" ? "Descripción" : "Descripción (opcional)"} htmlFor="descripcion">
        <input
          id="descripcion"
          name="descripcion"
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
          required={tipo === "gasto"}
          maxLength={120}
          autoComplete="off"
          placeholder={
            tipo === "gasto" ? "Ej.: Mercado del D1" : tipo === "prestamo" ? "Préstamo" : "Abono"
          }
          className={claseCampo}
        />
      </Campo>

      {/* Categoría (solo gastos) */}
      {tipo === "gasto" && (
        <Campo etiqueta="Categoría" htmlFor="categoria_id">
          <select
            id="categoria_id"
            name="categoria_id"
            value={categoriaId}
            onChange={(e) => setCategoriaId(e.target.value)}
            required
            className={claseCampo}
          >
            <option value="" disabled>
              Elige una categoría
            </option>
            {opcionesCategoria.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
                {!c.activa ? " (desactivada)" : ""}
              </option>
            ))}
          </select>
        </Campo>
      )}

      {/* Quién pagó */}
      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium text-slate-700">{etiquetaPagador}</span>
        <div className="grid grid-cols-2 gap-2">
          {miembros.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={pagadoPor === m.id}
              onClick={() => setPagadoPor(m.id)}
              className={`h-11 rounded-xl border text-sm font-semibold transition ${
                pagadoPor === m.id
                  ? "border-teal-600 bg-teal-50 text-teal-800"
                  : "border-slate-300 bg-white text-slate-700"
              }`}
            >
              {m.nombre}
              {m.id === miembroActualId ? " (tú)" : ""}
            </button>
          ))}
        </div>
        {tipo === "prestamo" && !pideCuotas && (
          <p className="text-sm text-slate-500">
            {otro} le quedará debiendo este valor a {pagador}.
          </p>
        )}
        {cuotasDelPrestamo && tieneCuotas && (
          <p className="rounded-xl bg-violet-50 p-3 text-sm text-violet-900">
            Es la primera de {cuotasDelPrestamo.total} cuotas. Los cambios solo aplican a esta
            cuota; las de los otros meses se editan desde su mes.
          </p>
        )}
        {esCuota && (
          <p className="rounded-xl bg-violet-50 p-3 text-sm text-violet-900">
            Es una cuota de un préstamo. Los cambios solo aplican a esta cuota.
          </p>
        )}
        {tipo === "abono" && (
          <p className="text-sm text-slate-500">
            Baja lo que {pagador} le debe a {otro}.
          </p>
        )}
      </div>

      {/* Reparto (solo gastos) */}
      {tipo === "gasto" && (
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-slate-700">Reparto</span>
          <div className="grid grid-cols-3 gap-2">
            {REPARTOS.map((r) => (
              <button
                key={r.valor}
                type="button"
                aria-pressed={porcentaje === r.valor}
                onClick={() => setPorcentaje(r.valor)}
                className={`min-h-11 rounded-xl border px-1 text-xs font-semibold transition ${
                  porcentaje === r.valor
                    ? "border-teal-600 bg-teal-50 text-teal-800"
                    : "border-slate-300 bg-white text-slate-700"
                }`}
              >
                {r.texto}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            {esReparto ? "O escribe otro:" : "Personalizado:"}
            <span className="relative">
              <input
                name="porcentaje_pagador"
                type="text"
                inputMode="decimal"
                value={porcentaje}
                onChange={(e) => setPorcentaje(e.target.value.replace(/[^\d.,]/g, "").slice(0, 6))}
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
            {porcentajeValido
              ? `${pagador} asume ${formatoPct(numPorcentaje)} y ${otro} asume ${formatoPct(100 - numPorcentaje)}.`
              : "Escribe un porcentaje entre 0 y 100."}
          </p>
        </div>
      )}

      {/* Cuotas (solo al crear un préstamo) */}
      {tipo === "prestamo" && !movimiento && (
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3">
          <label className="flex items-center gap-3 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              checked={enCuotas}
              onChange={(e) => setEnCuotas(e.target.checked)}
              className="size-5 accent-teal-700"
            />
            Se paga en cuotas mensuales
          </label>
          {enCuotas && (
            <>
              <label className="flex items-center justify-between gap-3 text-sm text-slate-700">
                Número de cuotas
                <input
                  name="cuotas"
                  type="text"
                  inputMode="numeric"
                  value={numCuotas}
                  onChange={(e) => setNumCuotas(e.target.value.replace(/\D/g, "").slice(0, 2))}
                  placeholder="Ej.: 6"
                  required
                  className="h-10 w-20 rounded-lg border border-slate-300 bg-white px-2 text-right text-base tabular-nums outline-none focus:border-teal-600"
                />
              </label>
              <p className="text-sm text-slate-600">
                {plan.length > 0
                  ? textoPlan(plan, otro, pagador)
                  : !cuotasValidas
                    ? `Escribe un número entre 2 y ${MAX_CUOTAS}.`
                    : "Escribe el valor del préstamo para ver las cuotas."}
              </p>
            </>
          )}
        </div>
      )}

      {/* Fecha */}
      <Campo etiqueta="Fecha" htmlFor="fecha">
        <input
          id="fecha"
          name="fecha"
          type="date"
          value={fecha}
          onChange={(e) => setFecha(e.target.value)}
          required
          {...limitesFecha}
          className={claseCampo}
        />
      </Campo>

      {/* Notas */}
      <Campo etiqueta="Notas (opcional)" htmlFor="notas">
        <textarea
          id="notas"
          name="notas"
          value={notas}
          onChange={(e) => setNotas(e.target.value)}
          maxLength={500}
          rows={2}
          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-base outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
        />
      </Campo>

      {error && (
        <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={guardando}
        className="h-12 rounded-2xl bg-teal-700 text-base font-semibold text-white shadow-sm active:bg-teal-800 disabled:opacity-60"
      >
        {guardando ? "Guardando…" : movimiento ? "Guardar cambios" : "Guardar"}
      </button>
    </form>
  );
}

function Campo({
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

function textoPlan(plan: ReturnType<typeof planDeCuotas>, deudor: string, acreedor: string) {
  const primera = plan[0];
  const ultima = plan[plan.length - 1];
  const montos =
    primera.valor === ultima.valor
      ? `${plan.length} cuotas de ${formatoCOP(primera.valor)}`
      : `${plan.length - 1} cuotas de ${formatoCOP(primera.valor)} y una última de ${formatoCOP(ultima.valor)}`;
  const desde = nombreMes(periodoDe(primera.fecha)).toLowerCase();
  const hasta = nombreMes(periodoDe(ultima.fecha)).toLowerCase();
  return `${montos}, de ${desde} a ${hasta}. Cada mes se suma solo la cuota de ese mes a lo que ${deudor} le debe a ${acreedor}.`;
}

function formatoPct(n: number) {
  return `${Math.round(n * 100) / 100}%`.replace(".", ",");
}

