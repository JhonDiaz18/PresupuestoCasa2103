import type { Metadata } from "next";
import { Suspense } from "react";
import { FilaCategoria, NuevaCategoria } from "@/components/categorias/categorias";
import { getMiembroActual } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Categorías · Gastos de la Casa" };

export default function CategoriasPage() {
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-xl font-semibold">Categorías</h1>
      <Suspense fallback={<div className="h-60 animate-pulse rounded-2xl bg-slate-200" />}>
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
  const { data, error } = await supabase
    .from("categorias")
    .select("id, nombre, color, activa")
    .order("nombre");
  if (error) {
    return <p className="rounded-2xl bg-red-50 p-4 text-sm text-red-800">{error.message}</p>;
  }
  const activas = (data ?? []).filter((c) => c.activa);
  const inactivas = (data ?? []).filter((c) => !c.activa);

  return (
    <>
      <NuevaCategoria cantidad={data?.length ?? 0} />

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold text-slate-500">Activas</h2>
        {activas.length > 0 ? (
          <ul className="flex flex-col divide-y divide-slate-100 rounded-2xl bg-white px-4 shadow-sm">
            {activas.map((c) => (
              <FilaCategoria key={`${c.id}-${c.nombre}-${c.color}-${c.activa}`} categoria={c} />
            ))}
          </ul>
        ) : (
          <p className="rounded-2xl bg-white p-4 text-sm text-slate-600 shadow-sm">
            No hay categorías activas.
          </p>
        )}
        <p className="px-1 text-xs text-slate-500">
          Toca el cuadro de color para cambiarlo. Una categoría desactivada ya no aparece para
          gastos nuevos ni en el presupuesto, pero sus movimientos se conservan.
        </p>
      </section>

      {inactivas.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold text-slate-500">Desactivadas</h2>
          <ul className="flex flex-col divide-y divide-slate-100 rounded-2xl bg-white px-4 opacity-80 shadow-sm">
            {inactivas.map((c) => (
              <FilaCategoria key={`${c.id}-${c.nombre}-${c.color}-${c.activa}`} categoria={c} />
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
