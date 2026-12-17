import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { Encabezado } from "@/components/movimientos/encabezado";
import { EsqueletoFormulario } from "@/components/movimientos/esqueleto-formulario";
import { BotonActivoRecurrente } from "@/components/recurrentes/boton-activo";
import { FormularioRecurrente } from "@/components/recurrentes/formulario-recurrente";
import { getMiembroActual } from "@/lib/auth";
import { cargarOpciones } from "@/lib/datos-movimiento";
import { hoyBogota } from "@/lib/fechas";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Editar gasto recurrente · Gastos de la Casa" };

export default function EditarRecurrentePage({ params }: PageProps<"/recurrentes/[id]">) {
  return (
    <div className="flex flex-col gap-5">
      <Encabezado titulo="Editar gasto recurrente" volverA="/recurrentes" />
      <Suspense fallback={<EsqueletoFormulario />}>
        <Editar params={params} />
      </Suspense>
    </div>
  );
}

async function Editar({ params }: { params: PageProps<"/recurrentes/[id]">["params"] }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const miembro = await getMiembroActual();
  if (!miembro) {
    return (
      <p className="rounded-2xl bg-amber-50 p-4 text-amber-900">
        Tu correo no está vinculado a ningún miembro de la casa.
      </p>
    );
  }
  const hoy = hoyBogota();
  const supabase = await createClient();
  const [{ data: recurrente }, opciones] = await Promise.all([
    supabase
      .from("gastos_recurrentes")
      .select(
        "id, descripcion, categoria_id, valor_estimado, pagado_por_habitual, porcentaje_pagador, dia_vencimiento, desde, activo",
      )
      .eq("id", id)
      .maybeSingle(),
    cargarOpciones(),
  ]);
  if (!recurrente) notFound();

  return (
    <>
      {opciones.error ? (
        <p className="rounded-2xl bg-red-50 p-4 text-sm text-red-800">{opciones.error}</p>
      ) : (
        <FormularioRecurrente
          miembros={opciones.miembros}
          categorias={opciones.categorias}
          miembroActualId={miembro.id}
          mesActual={hoy.slice(0, 7)}
          recurrente={recurrente}
        />
      )}
      <BotonActivoRecurrente id={recurrente.id} activo={recurrente.activo} />
    </>
  );
}
