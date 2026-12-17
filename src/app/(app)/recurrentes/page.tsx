import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getMiembroActual } from "@/lib/auth";
import { formatoCOP, nombreMes } from "@/lib/formato";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Gastos recurrentes · Gastos de la Casa" };

export default function RecurrentesPage() {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">Gastos recurrentes</h1>
        <Link
          href="/recurrentes/nuevo"
          className="rounded-xl bg-teal-700 px-3 py-2 text-sm font-semibold text-white active:bg-teal-800"
        >
          + Nuevo
        </Link>
      </div>
      <p className="-mt-3 text-sm text-slate-600">
        Gastos que se repiten cada mes. Aparecen solos en el mes como pendientes por confirmar.
      </p>
      <Suspense fallback={<div className="h-40 animate-pulse rounded-2xl bg-slate-200" />}>
        <Lista />
      </Suspense>
    </div>
  );
}

async function Lista() {
  const miembro = await getMiembroActual();
  if (!miembro) {
    return (
      <p className="rounded-2xl bg-amber-50 p-4 text-amber-900">
        Tu correo no está vinculado a ningún miembro de la casa.
      </p>
    );
  }
  const supabase = await createClient();
  const [recurrentes, miembros] = await Promise.all([
    supabase
      .from("gastos_recurrentes")
      .select(
        "id, descripcion, valor_estimado, dia_vencimiento, desde, activo, porcentaje_pagador, pagado_por_habitual, categoria:categorias(nombre, color)",
      )
      .order("descripcion"),
    supabase.from("miembros").select("id, nombre"),
  ]);
  if (recurrentes.error) {
    return (
      <p className="rounded-2xl bg-red-50 p-4 text-sm text-red-800">{recurrentes.error.message}</p>
    );
  }

  const nombre = (id: string | null) =>
    miembros.data?.find((m) => m.id === id)?.nombre ?? "Cualquiera";
  const filas = recurrentes.data ?? [];
  const activos = filas.filter((r) => r.activo);
  const inactivos = filas.filter((r) => !r.activo);

  if (filas.length === 0) {
    return (
      <p className="rounded-2xl bg-white p-4 text-sm text-slate-600 shadow-sm">
        Aún no hay gastos recurrentes. Agrega el arriendo, el internet o los servicios con el botón
        “+ Nuevo”.
      </p>
    );
  }

  const item = (r: (typeof filas)[number]) => {
    const porcentaje = Number(r.porcentaje_pagador);
    const detalle = [
      r.categoria?.nombre,
      r.dia_vencimiento ? `día ${r.dia_vencimiento}` : null,
      `paga ${nombre(r.pagado_por_habitual)}${porcentaje !== 50 ? ` (asume ${porcentaje}%)` : ""}`,
      `desde ${nombreMes(r.desde.slice(0, 7) + "-01").toLowerCase()}`,
    ]
      .filter(Boolean)
      .join(" · ");
    return (
      <li key={r.id}>
        <Link
          href={`/recurrentes/${r.id}`}
          className="-mx-4 flex items-center justify-between gap-3 px-4 py-3 active:bg-slate-50"
        >
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="flex items-center gap-2 font-medium">
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: r.categoria?.color ?? "#64748b" }}
              />
              <span className="truncate">{r.descripcion}</span>
            </span>
            <span className="text-xs text-slate-500">{detalle}</span>
          </span>
          <span className="flex shrink-0 items-center gap-2">
            <span className="font-semibold tabular-nums">{formatoCOP(r.valor_estimado)}</span>
            <span aria-hidden className="text-slate-300">
              ›
            </span>
          </span>
        </Link>
      </li>
    );
  };

  return (
    <>
      {activos.length > 0 ? (
        <ul className="flex flex-col divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white px-4 shadow-sm">
          {activos.map(item)}
        </ul>
      ) : (
        <p className="rounded-2xl bg-white p-4 text-sm text-slate-600 shadow-sm">
          No hay gastos recurrentes activos.
        </p>
      )}
      {inactivos.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold text-slate-500">Desactivados</h2>
          <ul className="flex flex-col divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white px-4 opacity-70 shadow-sm">
            {inactivos.map(item)}
          </ul>
        </section>
      )}
    </>
  );
}
