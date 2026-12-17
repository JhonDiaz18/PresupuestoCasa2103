import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Database, Tables } from "@/types/database";

type Funciones = Database["public"]["Functions"];
export type FilaResumen = Funciones["resumen_mes"]["Returns"][number];
export type FilaPresupuesto = Funciones["presupuesto_vs_real"]["Returns"][number];
export type Miembro = Pick<Tables<"miembros">, "id" | "nombre">;

export type MovimientoMes = Pick<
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
> & { categoria: { nombre: string; color: string } | null };

export type DatosMes = {
  resumen: FilaResumen[];
  presupuesto: FilaPresupuesto[];
  movimientos: MovimientoMes[];
  miembros: Miembro[];
  errores: string[];
};

/**
 * Carga todo lo que muestra la pantalla del mes.
 * Primero genera los recurrentes del mes (es idempotente) y luego lee, en paralelo,
 * los cálculos de las funciones SQL y los movimientos. No se recalcula nada aquí.
 */
export async function cargarMes(periodo: string): Promise<DatosMes> {
  const supabase = await createClient();
  const errores: string[] = [];

  const gen = await supabase.rpc("generar_recurrentes", { p_periodo: periodo });
  if (gen.error) errores.push(`No se pudieron generar los recurrentes: ${gen.error.message}`);

  const [resumen, presupuesto, movimientos, miembros] = await Promise.all([
    supabase.rpc("resumen_mes", { p_periodo: periodo }),
    supabase.rpc("presupuesto_vs_real", { p_periodo: periodo }),
    supabase
      .from("movimientos")
      .select(
        "id, tipo, estado, fecha, descripcion, valor, pagado_por, porcentaje_pagador, categoria_id, recurrente_id, prestamo_id, notas, categoria:categorias(nombre, color)",
      )
      .eq("periodo", periodo)
      .order("fecha", { ascending: false })
      .order("creado_en", { ascending: false }),
    supabase.from("miembros").select("id, nombre").order("nombre"),
  ]);

  for (const r of [resumen, presupuesto, movimientos, miembros]) {
    if (r.error) errores.push(r.error.message);
  }

  return {
    resumen: resumen.data ?? [],
    presupuesto: presupuesto.data ?? [],
    movimientos: (movimientos.data ?? []) as MovimientoMes[],
    miembros: miembros.data ?? [],
    errores,
  };
}
