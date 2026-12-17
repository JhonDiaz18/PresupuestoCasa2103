"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getMiembroActual } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { esquemaPesos, esquemaPorcentaje } from "@/lib/validacion";

export type ResultadoRecurrente = { error?: string };

const esquemaRecurrente = z.object({
  id: z.uuid().optional(),
  descripcion: z
    .string()
    .trim()
    .min(1, "Escribe una descripción.")
    .max(120, "La descripción es muy larga (máximo 120 letras)."),
  categoria_id: z.uuid({ error: "Elige una categoría." }),
  valor_estimado: esquemaPesos.refine((n) => n > 0, "Escribe un valor mayor que cero."),
  pagado_por_habitual: z.uuid({ error: "Elige quién paga normalmente." }),
  porcentaje_pagador: esquemaPorcentaje,
  dia_vencimiento: z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : Number(v)))
    .refine(
      (n) => n === null || (Number.isInteger(n) && n >= 1 && n <= 31),
      "El día de vencimiento debe estar entre 1 y 31.",
    ),
  desde: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Elige desde qué mes aplica.")
    .transform((m) => `${m}-01`),
});

function texto(formData: FormData, campo: string) {
  const v = formData.get(campo);
  return typeof v === "string" ? v : undefined;
}

/** Crea (sin id) o edita (con id) un gasto recurrente. Luego vuelve a la lista. */
export async function guardarRecurrente(formData: FormData): Promise<ResultadoRecurrente> {
  const miembro = await getMiembroActual();
  if (!miembro) return { error: "Tu usuario no está vinculado a la casa." };

  const parsed = esquemaRecurrente.safeParse({
    id: texto(formData, "id") || undefined,
    descripcion: texto(formData, "descripcion") ?? "",
    categoria_id: texto(formData, "categoria_id"),
    valor_estimado: texto(formData, "valor_estimado") ?? "",
    pagado_por_habitual: texto(formData, "pagado_por_habitual"),
    porcentaje_pagador: texto(formData, "porcentaje_pagador") ?? "",
    dia_vencimiento: texto(formData, "dia_vencimiento") ?? "",
    desde: texto(formData, "desde") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id, ...datos } = parsed.data;

  const supabase = await createClient();

  let categoriaActual: string | null = null;
  if (id) {
    const { data } = await supabase
      .from("gastos_recurrentes")
      .select("categoria_id")
      .eq("id", id)
      .maybeSingle();
    if (!data) return { error: "Ese gasto recurrente ya no existe." };
    categoriaActual = data.categoria_id;
  }

  // Categoría y miembro deben ser del hogar (RLS solo deja ver los del hogar).
  const [{ data: categoria }, { data: pagador }] = await Promise.all([
    supabase.from("categorias").select("id, activa").eq("id", datos.categoria_id).maybeSingle(),
    supabase.from("miembros").select("id").eq("id", datos.pagado_por_habitual).maybeSingle(),
  ]);
  if (!categoria || (!categoria.activa && categoria.id !== categoriaActual)) {
    return { error: "Elige una categoría." };
  }
  if (!pagador) return { error: "Elige quién paga normalmente." };

  const { error } = id
    ? await supabase.from("gastos_recurrentes").update(datos).eq("id", id)
    : await supabase.from("gastos_recurrentes").insert(datos);
  if (error) return { error: `No se pudo guardar: ${error.message}` };

  revalidatePath("/recurrentes");
  revalidatePath("/");
  redirect("/recurrentes");
}

/**
 * Activa o desactiva un recurrente. Desactivado ya no se genera en los meses que
 * se abran después; los pendientes que ya existen se quedan (se pueden omitir).
 */
export async function cambiarActivoRecurrente(
  id: string,
  activo: boolean,
): Promise<ResultadoRecurrente> {
  const miembro = await getMiembroActual();
  if (!miembro) return { error: "Tu usuario no está vinculado a la casa." };
  if (!z.uuid().safeParse(id).success) return { error: "Datos inválidos." };

  const supabase = await createClient();
  const { error } = await supabase.from("gastos_recurrentes").update({ activo }).eq("id", id);
  if (error) return { error: `No se pudo cambiar: ${error.message}` };

  revalidatePath("/recurrentes");
  revalidatePath(`/recurrentes/${id}`);
  revalidatePath("/");
  return {};
}
