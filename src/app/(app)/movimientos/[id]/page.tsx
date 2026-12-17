import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { BotonEliminar } from "@/components/movimientos/boton-eliminar";
import { Encabezado } from "@/components/movimientos/encabezado";
import { EsqueletoFormulario } from "@/components/movimientos/esqueleto-formulario";
import { FormularioMovimiento } from "@/components/movimientos/formulario-movimiento";
import { getMiembroActual } from "@/lib/auth";
import { cargarCuotas, cargarMovimiento, cargarOpciones } from "@/lib/datos-movimiento";
import { hoyBogota, paramDePeriodo, periodoDe } from "@/lib/fechas";

export const metadata: Metadata = { title: "Editar movimiento · Gastos de la Casa" };

export default function EditarMovimientoPage({ params }: PageProps<"/movimientos/[id]">) {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col gap-5">
          <Encabezado titulo="Editar movimiento" volverA="/" />
          <EsqueletoFormulario />
        </div>
      }
    >
      <Editar params={params} />
    </Suspense>
  );
}

async function Editar({ params }: { params: PageProps<"/movimientos/[id]">["params"] }) {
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
  const [movimiento, opciones] = await Promise.all([cargarMovimiento(id), cargarOpciones()]);
  if (!movimiento) notFound();
  // Solo la cuota 1 (sin prestamo_id) puede tener cuotas que apunten a ella.
  const cuotas =
    movimiento.tipo === "prestamo" && !movimiento.prestamo_id
      ? await cargarCuotas(movimiento.id)
      : undefined;

  const volverA = `/?mes=${paramDePeriodo(periodoDe(movimiento.fecha))}`;
  const esRecurrente = Boolean(movimiento.recurrente_id);

  return (
    <div className="flex flex-col gap-5">
      <Encabezado titulo="Editar movimiento" volverA={volverA} />
      {opciones.error ? (
        <p className="rounded-2xl bg-red-50 p-4 text-sm text-red-800">{opciones.error}</p>
      ) : (
        <FormularioMovimiento
          miembros={opciones.miembros}
          categorias={opciones.categorias}
          miembroActualId={miembro.id}
          hoy={hoy}
          movimiento={movimiento}
          cuotasDelPrestamo={cuotas}
        />
      )}
      <BotonEliminar
        id={movimiento.id}
        esRecurrente={esRecurrente}
        cuotas={cuotas?.total ? cuotas : undefined}
      />
    </div>
  );
}
