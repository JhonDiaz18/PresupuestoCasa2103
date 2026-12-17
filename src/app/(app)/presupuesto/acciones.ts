"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getMiembroActual } from "@/lib/auth";
import { nombreMes } from "@/lib/formato";
import { sumarMeses } from "@/lib/fechas";
import { createClient } from "@/lib/supabase/server";
import { esquemaPeriodo, esquemaPesos } from "@/lib/validacion";

export type ResultadoPresupuesto = { ok?: string; error?: string };

/**
 * Guarda el presupuesto de un mes. Cada campo "valor_<categoria_id>" es el valor
 * de esa categoría; vacío o 0 quita el presupuesto de esa categoría en ese mes.
 */
export async function guardarPresupuesto(formData: FormData): Promise<ResultadoPresupuesto> {
  const miembro = await getMiembroActual();
  if (!miembro) return { error: "Tu usuario no está vinculado a la casa." };

  const periodo = esquemaPeriodo.safeParse(formData.get("periodo"));
  if (!periodo.success) return { error: "Mes inválido." };

  const conValor: { categoria_id: string; valor: number }[] = [];
  const sinValor: string[] = [];
  for (const [campo, crudo] of formData.entries()) {
    if (!campo.startsWith("valor_") || typeof crudo !== "string") continue;
    const id = z.uuid().safeParse(campo.slice("valor_".length));
    const valor = esquemaPesos.safeParse(crudo);
    if (!id.success) continue;
    if (!valor.success) return { error: valor.error.issues[0].message };
    if (valor.data > 0) conValor.push({ categoria_id: id.data, valor: valor.data });
    else sinValor.push(id.data);
  }

  const supabase = await createClient();

  // Solo categorías del hogar (RLS solo deja ver las del hogar).
  if (conValor.length > 0) {
    const { data: propias } = await supabase
      .from("categorias")
      .select("id")
      .in(
        "id",
        conValor.map((f) => f.categoria_id),
      );
    const ids = new Set((propias ?? []).map((c) => c.id));
    if (conValor.some((f) => !ids.has(f.categoria_id))) {
      return { error: "Hay una categoría que no es de la casa." };
    }
  }

  if (conValor.length > 0) {
    const { error } = await supabase.from("presupuestos").upsert(
      conValor.map((f) => ({ ...f, hogar_id: miembro.hogarId, periodo: periodo.data })),
      { onConflict: "hogar_id,periodo,categoria_id" },
    );
    if (error) return { error: `No se pudo guardar: ${error.message}` };
  }
  if (sinValor.length > 0) {
    const { error } = await supabase
      .from("presupuestos")
      .delete()
      .eq("periodo", periodo.data)
      .in("categoria_id", sinValor);
    if (error) return { error: `No se pudo guardar: ${error.message}` };
  }

  revalidatePath("/");
  revalidatePath("/presupuesto");
  return { ok: "Presupuesto guardado." };
}

/** Copia el presupuesto del mes anterior sin sobrescribir lo que ya tenga este mes. */
export async function copiarMesAnterior(periodo: string): Promise<ResultadoPresupuesto> {
  const miembro = await getMiembroActual();
  if (!miembro) return { error: "Tu usuario no está vinculado a la casa." };
  const destino = esquemaPeriodo.safeParse(periodo);
  if (!destino.success) return { error: "Mes inválido." };

  const anterior = sumarMeses(destino.data, -1);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("copiar_presupuesto", {
    p_desde: anterior,
    p_hasta: destino.data,
  });
  if (error) return { error: `No se pudo copiar: ${error.message}` };

  revalidatePath("/");
  revalidatePath("/presupuesto");
  const mes = nombreMes(anterior).toLowerCase();
  if (!data) {
    return {
      ok: `No había nada nuevo que copiar de ${mes}: no tiene presupuesto, o esas categorías ya tenían valor aquí.`,
    };
  }
  return {
    ok: `Se ${data === 1 ? "copió 1 categoría" : `copiaron ${data} categorías`} de ${mes}.`,
  };
}
