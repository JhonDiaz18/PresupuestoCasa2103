import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/types/database";
import type { Miembro } from "@/lib/datos-mes";

export type CategoriaOpcion = Pick<Tables<"categorias">, "id" | "nombre" | "color" | "activa">;

export type MovimientoEditable = Pick<
  Tables<"movimientos">,
  | "id"
  | "tipo"
  | "estado"
  | "fecha"
  | "descripcion"
  | "valor"
  | "pagado_por"
  | "porcentaje_pagador"
  | "categoria_id"
  | "recurrente_id"
  | "prestamo_id"
  | "notas"
>;

/** Miembros y categorías para el formulario de movimiento. */
export async function cargarOpciones(): Promise<{
  miembros: Miembro[];
  categorias: CategoriaOpcion[];
  error?: string;
}> {
  const supabase = await createClient();
  const [miembros, categorias] = await Promise.all([
    supabase.from("miembros").select("id, nombre").order("nombre"),
    supabase.from("categorias").select("id, nombre, color, activa").order("nombre"),
  ]);
  return {
    miembros: miembros.data ?? [],
    categorias: categorias.data ?? [],
    error: miembros.error?.message ?? categorias.error?.message,
  };
}

/** Un movimiento del hogar por id (RLS solo deja ver los del hogar). */
export async function cargarMovimiento(id: string): Promise<MovimientoEditable | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("movimientos")
    .select(
      "id, tipo, estado, fecha, descripcion, valor, pagado_por, porcentaje_pagador, categoria_id, recurrente_id, prestamo_id, notas",
    )
    .eq("id", id)
    .maybeSingle();
  return data;
}

export type ResumenCuotas = { total: number };

/**
 * Si el movimiento es la cuota 1 de un préstamo en cuotas, cuántas cuotas tiene
 * en total (ella más las que apuntan a ella). Si no tiene cuotas, total = 0.
 */
export async function cargarCuotas(prestamoId: string): Promise<ResumenCuotas> {
  const supabase = await createClient();
  const { count } = await supabase
    .from("movimientos")
    .select("id", { count: "exact", head: true })
    .eq("prestamo_id", prestamoId);
  return { total: count ? count + 1 : 0 };
}
