import type { Metadata } from "next";
import { Suspense } from "react";
import { SelectorMes } from "@/components/mes/selector-mes";
import { EsqueletoFormulario } from "@/components/movimientos/esqueleto-formulario";
import {
  FormularioPresupuesto,
  type FilaFormularioPresupuesto,
} from "@/components/presupuesto/formulario-presupuesto";
import { getMiembroActual } from "@/lib/auth";
import { hoyBogota, paramDePeriodo, periodoDe, periodoDesdeParam, sumarMeses } from "@/lib/fechas";
import { nombreMes } from "@/lib/formato";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Presupuesto · Gastos de la Casa" };

export default function PresupuestoPage({ searchParams }: PageProps<"/presupuesto">) {
  return (
    <div className="flex flex-col gap-5">
      <Suspense fallback={<EsqueletoFormulario />}>
        <Presupuesto searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Presupuesto({
  searchParams,
}: {
  searchParams: PageProps<"/presupuesto">["searchParams"];
}) {
  const { mes } = await searchParams;
  const miembro = await getMiembroActual();
  if (!miembro) {
    return (
      <p className="rounded-2xl bg-amber-50 p-4 text-amber-900">
        Tu correo no está vinculado a ningún miembro de la casa.
      </p>
    );
  }
  const hoy = hoyBogota();
  const periodo = periodoDesdeParam(mes, hoy);
  const periodoActual = periodoDe(hoy);

  const supabase = await createClient();
  const [categorias, presupuestos, real] = await Promise.all([
    supabase.from("categorias").select("id, nombre, color, activa").order("nombre"),
    supabase.from("presupuestos").select("categoria_id, valor").eq("periodo", periodo),
    supabase.rpc("presupuesto_vs_real", { p_periodo: periodo }),
  ]);
  const error = categorias.error ?? presupuestos.error ?? real.error;

  const valorDe = new Map((presupuestos.data ?? []).map((p) => [p.categoria_id, Number(p.valor)]));
  const gastadoDe = new Map(
    (real.data ?? []).map((r) => [r.categoria_id, Number(r.gastado)]),
  );
  // Activas, más las desactivadas que aún tengan presupuesto este mes (para poder quitarlo).
  const filas: FilaFormularioPresupuesto[] = (categorias.data ?? [])
    .filter((c) => c.activa || valorDe.has(c.id))
    .map((c) => ({
      id: c.id,
      nombre: c.nombre,
      color: c.color,
      activa: c.activa,
      valor: valorDe.get(c.id) ?? 0,
      gastado: gastadoDe.get(c.id) ?? 0,
    }));
  // Si cambian los datos del servidor (por ejemplo al copiar), el formulario se vuelve a armar.
  const firma = periodo + filas.map((f) => `${f.id}:${f.valor}`).join(",");

  return (
    <>
      <SelectorMes
        ruta="/presupuesto"
        titulo={`Presupuesto · ${nombreMes(periodo)}`}
        anterior={paramDePeriodo(sumarMeses(periodo, -1))}
        siguiente={paramDePeriodo(sumarMeses(periodo, 1))}
        irAHoy={periodo === periodoActual ? null : paramDePeriodo(periodoActual)}
      />
      {error && (
        <p role="alert" className="rounded-2xl bg-red-50 p-4 text-sm text-red-800">
          {error.message}
        </p>
      )}
      <FormularioPresupuesto
        firma={firma}
        periodo={periodo}
        filas={filas}
        mesAnterior={nombreMes(sumarMeses(periodo, -1)).toLowerCase()}
      />
    </>
  );
}
