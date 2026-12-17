import type { Metadata } from "next";
import { Suspense } from "react";
import { Encabezado } from "@/components/movimientos/encabezado";
import { EsqueletoFormulario } from "@/components/movimientos/esqueleto-formulario";
import { FormularioMovimiento } from "@/components/movimientos/formulario-movimiento";
import { getMiembroActual } from "@/lib/auth";
import { cargarOpciones } from "@/lib/datos-movimiento";
import { hoyBogota } from "@/lib/fechas";

export const metadata: Metadata = { title: "Nuevo movimiento · Gastos de la Casa" };

export default function NuevoMovimientoPage() {
  return (
    <div className="flex flex-col gap-5">
      <Encabezado titulo="Nuevo movimiento" volverA="/" />
      <Suspense fallback={<EsqueletoFormulario />}>
        <Formulario />
      </Suspense>
    </div>
  );
}

async function Formulario() {
  const miembro = await getMiembroActual();
  if (!miembro) {
    return (
      <p className="rounded-2xl bg-amber-50 p-4 text-amber-900">
        Tu correo no está vinculado a ningún miembro de la casa.
      </p>
    );
  }
  // hoyBogota() lee la hora: va después de getMiembroActual (que ya llamó a io()).
  const hoy = hoyBogota();
  const { miembros, categorias, error } = await cargarOpciones();
  if (error) {
    return <p className="rounded-2xl bg-red-50 p-4 text-sm text-red-800">{error}</p>;
  }

  return (
    <FormularioMovimiento
      miembros={miembros}
      categorias={categorias}
      miembroActualId={miembro.id}
      hoy={hoy}
    />
  );
}
