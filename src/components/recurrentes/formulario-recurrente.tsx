"use client";

import { useState, useTransition } from "react";
import { guardarRecurrente } from "@/app/(app)/recurrentes/acciones";
import {
  BotonGuardar,
  Campo,
  claseCampo,
  MensajeError,
  SelectorMiembro,
  SelectorReparto,
} from "@/components/campos";
import { InputDinero } from "@/components/input-dinero";
import type { Miembro } from "@/lib/datos-mes";
import type { CategoriaOpcion } from "@/lib/datos-movimiento";
import type { Tables } from "@/types/database";

export type RecurrenteEditable = Pick<
  Tables<"gastos_recurrentes">,
  | "id"
  | "descripcion"
  | "categoria_id"
  | "valor_estimado"
  | "pagado_por_habitual"
  | "porcentaje_pagador"
  | "dia_vencimiento"
  | "desde"
  | "activo"
>;

type Props = {
  miembros: Miembro[];
  categorias: CategoriaOpcion[];
  miembroActualId: string;
  /** Mes actual, "2027-01". */
  mesActual: string;
  recurrente?: RecurrenteEditable;
};

/** Plantilla de gasto recurrente (arriendo, internet, servicios…). */
export function FormularioRecurrente({
  miembros,
  categorias,
  miembroActualId,
  mesActual,
  recurrente,
}: Props) {
  const [descripcion, setDescripcion] = useState(recurrente?.descripcion ?? "");
  const [categoriaId, setCategoriaId] = useState(recurrente?.categoria_id ?? "");
  const [pagadoPor, setPagadoPor] = useState(recurrente?.pagado_por_habitual ?? miembroActualId);
  const [porcentaje, setPorcentaje] = useState(
    recurrente ? String(Number(recurrente.porcentaje_pagador)) : "50",
  );
  const [dia, setDia] = useState(
    recurrente?.dia_vencimiento ? String(recurrente.dia_vencimiento) : "",
  );
  const [desde, setDesde] = useState(recurrente ? recurrente.desde.slice(0, 7) : mesActual);
  const [error, setError] = useState<string>();
  const [guardando, startTransition] = useTransition();

  const nombre = (id: string) => miembros.find((m) => m.id === id)?.nombre ?? "—";
  const otro = miembros.find((m) => m.id !== pagadoPor)?.nombre ?? "el otro";
  const opcionesCategoria = categorias.filter((c) => c.activa || c.id === recurrente?.categoria_id);

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(undefined);
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const r = await guardarRecurrente(formData);
      if (r?.error) setError(r.error);
    });
  }

  return (
    <form onSubmit={enviar} className="flex flex-col gap-5">
      {recurrente && <input type="hidden" name="id" value={recurrente.id} />}
      <input type="hidden" name="pagado_por_habitual" value={pagadoPor} />

      <Campo etiqueta="Descripción" htmlFor="descripcion">
        <input
          id="descripcion"
          name="descripcion"
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
          required
          maxLength={120}
          autoComplete="off"
          placeholder="Ej.: Arriendo"
          autoFocus={!recurrente}
          className={claseCampo}
        />
      </Campo>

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

      <Campo etiqueta="Valor estimado" htmlFor="valor_estimado">
        <InputDinero
          id="valor_estimado"
          name="valor_estimado"
          required
          defaultValue={recurrente?.valor_estimado}
        />
      </Campo>
      <p className="-mt-3 text-sm text-slate-500">
        Cada mes lo confirmas con el valor real.
      </p>

      <SelectorMiembro
        etiqueta="¿Quién paga normalmente?"
        miembros={miembros}
        valor={pagadoPor}
        onCambio={setPagadoPor}
        miembroActualId={miembroActualId}
      />

      <SelectorReparto
        porcentaje={porcentaje}
        onCambio={setPorcentaje}
        pagador={nombre(pagadoPor)}
        otro={otro}
      />

      <div className="grid grid-cols-2 gap-3">
        <Campo etiqueta="Día de pago (opcional)" htmlFor="dia_vencimiento">
          <input
            id="dia_vencimiento"
            name="dia_vencimiento"
            type="text"
            inputMode="numeric"
            value={dia}
            onChange={(e) => setDia(e.target.value.replace(/\D/g, "").slice(0, 2))}
            placeholder="Ej.: 5"
            className={claseCampo}
          />
        </Campo>
        <Campo etiqueta="Desde el mes" htmlFor="desde">
          <input
            id="desde"
            name="desde"
            type="month"
            placeholder="AAAA-MM"
            pattern="\d{4}-\d{2}"
            value={desde}
            onChange={(e) => setDesde(e.target.value)}
            required
            className={claseCampo}
          />
        </Campo>
      </div>

      {recurrente && (
        <p className="rounded-xl bg-slate-100 p-3 text-sm text-slate-600">
          Los cambios aplican a los meses que todavía no se han abierto. Los pendientes que ya
          aparecen en un mes no cambian: ajústalos al confirmarlos.
        </p>
      )}

      <MensajeError error={error} />
      <BotonGuardar guardando={guardando} texto={recurrente ? "Guardar cambios" : "Guardar"} />
    </form>
  );
}
