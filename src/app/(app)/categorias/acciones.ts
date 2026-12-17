"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getMiembroActual } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { esquemaColor } from "@/lib/validacion";

export type ResultadoCategoria = { ok?: boolean; error?: string };

const esquemaCategoria = z.object({
  nombre: z
    .string()
    .trim()
    .min(1, "Escribe el nombre.")
    .max(40, "El nombre es muy largo (máximo 40 letras)."),
  color: esquemaColor,
});

function mensaje(error: { code?: string; message: string }) {
  if (error.code === "23505") return "Ya existe una categoría con ese nombre.";
  return `No se pudo guardar: ${error.message}`;
}

// Las categorías aparecen en casi todas las pantallas.
function revalidarTodo() {
  revalidatePath("/", "layout");
}

export async function crearCategoria(formData: FormData): Promise<ResultadoCategoria> {
  if (!(await getMiembroActual())) return { error: "Tu usuario no está vinculado a la casa." };
  const parsed = esquemaCategoria.safeParse({
    nombre: formData.get("nombre"),
    color: formData.get("color"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.from("categorias").insert(parsed.data);
  if (error) return { error: mensaje(error) };
  revalidarTodo();
  return { ok: true };
}

export async function actualizarCategoria(formData: FormData): Promise<ResultadoCategoria> {
  if (!(await getMiembroActual())) return { error: "Tu usuario no está vinculado a la casa." };
  const id = z.uuid().safeParse(formData.get("id"));
  const parsed = esquemaCategoria.safeParse({
    nombre: formData.get("nombre"),
    color: formData.get("color"),
  });
  if (!id.success) return { error: "Datos inválidos." };
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.from("categorias").update(parsed.data).eq("id", id.data);
  if (error) return { error: mensaje(error) };
  revalidarTodo();
  return { ok: true };
}

/** Desactivada: no aparece para nuevos gastos ni en el presupuesto, pero su historia se conserva. */
export async function cambiarActivaCategoria(
  id: string,
  activa: boolean,
): Promise<ResultadoCategoria> {
  if (!(await getMiembroActual())) return { error: "Tu usuario no está vinculado a la casa." };
  if (!z.uuid().safeParse(id).success) return { error: "Datos inválidos." };

  const supabase = await createClient();
  const { error } = await supabase.from("categorias").update({ activa }).eq("id", id);
  if (error) return { error: mensaje(error) };
  revalidarTodo();
  return { ok: true };
}

/**
 * Borra una categoría solo si no tiene movimientos ni gastos recurrentes.
 * Si los tiene, hay que desactivarla. Sus valores de presupuesto se borran con ella.
 */
export async function eliminarCategoria(id: string): Promise<ResultadoCategoria> {
  if (!(await getMiembroActual())) return { error: "Tu usuario no está vinculado a la casa." };
  if (!z.uuid().safeParse(id).success) return { error: "Datos inválidos." };

  const supabase = await createClient();
  const [movs, recs] = await Promise.all([
    supabase
      .from("movimientos")
      .select("id", { count: "exact", head: true })
      .eq("categoria_id", id),
    supabase
      .from("gastos_recurrentes")
      .select("id", { count: "exact", head: true })
      .eq("categoria_id", id),
  ]);
  if (movs.error || recs.error) {
    return { error: `No se pudo revisar la categoría: ${(movs.error ?? recs.error)!.message}` };
  }
  if (movs.count || recs.count) {
    const partes = [
      movs.count ? `${movs.count} movimiento${movs.count === 1 ? "" : "s"}` : null,
      recs.count ? `${recs.count} gasto${recs.count === 1 ? "" : "s"} recurrente${recs.count === 1 ? "" : "s"}` : null,
    ].filter(Boolean);
    return {
      error: `No se puede borrar: tiene ${partes.join(" y ")}. Desactívala en su lugar.`,
    };
  }

  const { error } = await supabase.from("categorias").delete().eq("id", id);
  if (error) {
    if (error.code === "23503") {
      return { error: "No se puede borrar porque está en uso. Desactívala en su lugar." };
    }
    return { error: `No se pudo borrar: ${error.message}` };
  }
  revalidarTodo();
  return { ok: true };
}
