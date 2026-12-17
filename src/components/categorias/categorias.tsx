"use client";

import { useState, useTransition } from "react";
import {
  actualizarCategoria,
  cambiarActivaCategoria,
  crearCategoria,
  eliminarCategoria,
} from "@/app/(app)/categorias/acciones";
import { MensajeError } from "@/components/campos";

export type CategoriaFila = { id: string; nombre: string; color: string; activa: boolean };

const COLORES = ["#0f766e", "#2563eb", "#7c3aed", "#db2777", "#ea580c", "#ca8a04", "#16a34a", "#64748b"];

const claseNombre =
  "h-11 min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-base outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20";

function SelectorColor({
  valor,
  onCambio,
  etiqueta,
}: {
  valor: string;
  onCambio: (c: string) => void;
  etiqueta: string;
}) {
  return (
    <label
      className="relative size-11 shrink-0 cursor-pointer overflow-hidden rounded-xl border border-slate-300"
      style={{ backgroundColor: valor }}
    >
      <span className="sr-only">{etiqueta}</span>
      <input
        type="color"
        name="color"
        value={valor}
        onChange={(e) => onCambio(e.target.value)}
        className="absolute inset-0 size-full cursor-pointer opacity-0"
      />
    </label>
  );
}

/** Formulario para agregar una categoría. */
export function NuevaCategoria({ cantidad }: { cantidad: number }) {
  const [nombre, setNombre] = useState("");
  const [color, setColor] = useState(COLORES[cantidad % COLORES.length]);
  const [error, setError] = useState<string>();
  const [guardando, startTransition] = useTransition();

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(undefined);
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const r = await crearCategoria(formData);
      if (r.error) setError(r.error);
      else {
        setNombre("");
        setColor(COLORES[(cantidad + 1) % COLORES.length]);
      }
    });
  }

  return (
    <form onSubmit={enviar} className="flex flex-col gap-2 rounded-2xl bg-white p-4 shadow-sm">
      <span className="text-sm font-medium text-slate-700">Nueva categoría</span>
      <div className="flex gap-2">
        <SelectorColor valor={color} onCambio={setColor} etiqueta="Color de la nueva categoría" />
        <input
          name="nombre"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          required
          maxLength={40}
          autoComplete="off"
          placeholder="Ej.: Mascotas"
          aria-label="Nombre de la nueva categoría"
          className={claseNombre}
        />
        <button
          type="submit"
          disabled={guardando}
          className="h-11 shrink-0 rounded-xl bg-teal-700 px-4 font-semibold text-white active:bg-teal-800 disabled:opacity-60"
        >
          {guardando ? "…" : "Agregar"}
        </button>
      </div>
      <div className="flex gap-1.5">
        {COLORES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setColor(c)}
            aria-label={`Usar el color ${c}`}
            aria-pressed={color === c}
            className={`size-7 rounded-full ${color === c ? "ring-2 ring-slate-900 ring-offset-2" : ""}`}
            style={{ backgroundColor: c }}
          />
        ))}
      </div>
      <MensajeError error={error} />
    </form>
  );
}

/** Una categoría: cambiar nombre y color, desactivar o borrar. */
export function FilaCategoria({ categoria }: { categoria: CategoriaFila }) {
  const [nombre, setNombre] = useState(categoria.nombre);
  const [color, setColor] = useState(categoria.color);
  const [error, setError] = useState<string>();
  const [aviso, setAviso] = useState<string>();
  const [borrando, setBorrando] = useState(false);
  const [pendiente, startTransition] = useTransition();
  const cambio = nombre.trim() !== categoria.nombre || color !== categoria.color;

  function ejecutar(accion: () => Promise<{ error?: string }>, exito?: string) {
    setError(undefined);
    setAviso(undefined);
    startTransition(async () => {
      const r = await accion();
      if (r.error) setError(r.error);
      else if (exito) setAviso(exito);
    });
  }

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    ejecutar(() => actualizarCategoria(formData), "Guardado.");
  }

  return (
    <li className="flex flex-col gap-2 py-3">
      <form onSubmit={enviar} className="flex gap-2">
        <input type="hidden" name="id" value={categoria.id} />
        <SelectorColor valor={color} onCambio={setColor} etiqueta={`Color de ${categoria.nombre}`} />
        <input
          name="nombre"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          required
          maxLength={40}
          aria-label={`Nombre de ${categoria.nombre}`}
          className={claseNombre}
        />
        {cambio && (
          <button
            type="submit"
            disabled={pendiente}
            className="h-11 shrink-0 rounded-xl bg-teal-700 px-3 text-sm font-semibold text-white active:bg-teal-800 disabled:opacity-60"
          >
            Guardar
          </button>
        )}
      </form>

      {borrando ? (
        <div className="flex flex-col gap-2 rounded-xl bg-rose-50 p-3">
          <p className="text-sm text-rose-900">
            ¿Borrar “{categoria.nombre}”? Solo se puede si no tiene movimientos ni gastos
            recurrentes. No se puede deshacer.
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setBorrando(false)}
              className="h-10 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-700"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={pendiente}
              onClick={() => {
                setBorrando(false);
                ejecutar(() => eliminarCategoria(categoria.id));
              }}
              className="h-10 rounded-xl bg-rose-700 text-sm font-semibold text-white disabled:opacity-60"
            >
              Sí, borrar
            </button>
          </div>
        </div>
      ) : (
        <div className="flex gap-4 pl-[3.25rem] text-sm">
          <button
            type="button"
            disabled={pendiente}
            onClick={() =>
              ejecutar(() => cambiarActivaCategoria(categoria.id, !categoria.activa))
            }
            className="font-medium text-teal-700 disabled:opacity-60"
          >
            {categoria.activa ? "Desactivar" : "Activar"}
          </button>
          <button
            type="button"
            disabled={pendiente}
            onClick={() => setBorrando(true)}
            className="font-medium text-rose-700 disabled:opacity-60"
          >
            Borrar
          </button>
          {aviso && <span className="text-emerald-700">{aviso}</span>}
        </div>
      )}
      <MensajeError error={error} />
    </li>
  );
}
