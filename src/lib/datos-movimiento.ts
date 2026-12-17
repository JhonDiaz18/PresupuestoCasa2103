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

export type ResumenCuotas = { total: number; confirmadas: number };

/** Cuántas cuotas tiene un préstamo y cuántas ya se pagaron (confirmadas). */
export async function cargarCuotas(prestamoId: string): Promise<ResumenCuotas> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("movimientos")
    .select("estado")
    .eq("prestamo_id", prestamoId);
  const filas = data ?? [];
  return {
    total: filas.length,
    confirmadas: filas.filter((f) => f.estado === "confirmado").length,
  };
}
