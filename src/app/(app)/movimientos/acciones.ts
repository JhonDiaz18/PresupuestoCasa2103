"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getMiembroActual } from "@/lib/auth";
import { descripcionCuota, MAX_CUOTAS, planDeCuotas } from "@/lib/cuotas";
import { paramDePeriodo, periodoDe } from "@/lib/fechas";
import { createClient } from "@/lib/supabase/server";

export type ResultadoMovimiento = { error?: string };

const esquemaFecha = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Elige una fecha válida.")
  .refine((f) => {
    const d = new Date(`${f}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === f;
  }, "Elige una fecha válida.")
  .refine((f) => f >= "2000-01-01" && f <= "2100-12-31", "Elige una fecha válida.");

const esquemaMovimiento = z
  .object({
    id: z.uuid().optional(),
    tipo: z.enum(["gasto", "prestamo", "abono"], { error: "Elige el tipo de movimiento." }),
    valor: z
      .string()
      .transform((v) => Number(v.replace(/\D/g, "")))
      .refine((n) => Number.isFinite(n) && n > 0, "Escribe un valor mayor que cero.")
      .refine((n) => n < 1e12, "El valor es demasiado grande."),
    descripcion: z.string().trim().max(120, "La descripción es muy larga (máximo 120 letras)."),
    categoria_id: z.string().optional(),
    pagado_por: z.uuid({ error: "Elige quién pagó." }),
    fecha: esquemaFecha,
    porcentaje_pagador: z.string().optional(),
    notas: z.string().trim().max(500, "Las notas son muy largas (máximo 500 letras).").optional(),
    cuotas: z.string().optional(),
  })
  .transform((d, ctx) => {
    const esGasto = d.tipo === "gasto";

    if (esGasto && !d.descripcion) {
      ctx.addIssue({ code: "custom", message: "Escribe una descripción." });
      return z.NEVER;
    }

    const categoria = z.uuid().safeParse(d.categoria_id);
    if (esGasto && !categoria.success) {
      ctx.addIssue({ code: "custom", message: "Elige una categoría." });
      return z.NEVER;
    }

    let porcentaje = 0;
    if (esGasto) {
      porcentaje = Number(String(d.porcentaje_pagador ?? "").replace(",", "."));
      if (!Number.isFinite(porcentaje) || porcentaje < 0 || porcentaje > 100) {
        ctx.addIssue({ code: "custom", message: "El reparto debe estar entre 0% y 100%." });
        return z.NEVER;
      }
      porcentaje = Math.round(porcentaje * 100) / 100;
    }

    // Cuotas: solo al crear un préstamo. Vacío o 1 = se paga de una vez.
    let cuotas = 1;
    if (d.tipo === "prestamo" && !d.id && d.cuotas) {
      cuotas = Number(d.cuotas);
      if (!Number.isInteger(cuotas) || cuotas < 1 || cuotas > MAX_CUOTAS) {
        ctx.addIssue({
          code: "custom",
          message: `El número de cuotas debe estar entre 2 y ${MAX_CUOTAS}.`,
        });
        return z.NEVER;
      }
      if (cuotas > d.valor) {
        ctx.addIssue({ code: "custom", message: "Hay más cuotas que pesos en el préstamo." });
        return z.NEVER;
      }
    }

    return {
      id: d.id,
      tipo: d.tipo,
      valor: d.valor,
      descripcion: d.descripcion || (d.tipo === "prestamo" ? "Préstamo" : "Abono"),
      categoria_id: esGasto && categoria.success ? categoria.data : null,
      pagado_por: d.pagado_por,
      fecha: d.fecha,
      porcentaje_pagador: porcentaje,
      notas: d.notas ? d.notas : null,
      cuotas,
    };
  });

function texto(formData: FormData, campo: string) {
  const v = formData.get(campo);
  return typeof v === "string" ? v : undefined;
}

/** Crea un movimiento (sin id) o edita uno existente (con id). Luego vuelve al mes. */
export async function guardarMovimiento(formData: FormData): Promise<ResultadoMovimiento> {
  const miembro = await getMiembroActual();
  if (!miembro) return { error: "Tu usuario no está vinculado a la casa." };

  const parsed = esquemaMovimiento.safeParse({
    id: texto(formData, "id") || undefined,
    tipo: texto(formData, "tipo"),
    valor: texto(formData, "valor") ?? "",
    descripcion: texto(formData, "descripcion") ?? "",
    categoria_id: texto(formData, "categoria_id"),
    pagado_por: texto(formData, "pagado_por"),
    fecha: texto(formData, "fecha") ?? "",
    porcentaje_pagador: texto(formData, "porcentaje_pagador"),
    notas: texto(formData, "notas"),
    cuotas: texto(formData, "cuotas") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const datos = parsed.data;

  const supabase = await createClient();

  // Quién pagó debe ser del hogar (RLS solo deja ver los miembros del hogar).
  const { data: pagador } = await supabase
    .from("miembros")
    .select("id")
    .eq("id", datos.pagado_por)
    .maybeSingle();
  if (!pagador) return { error: "Elige quién pagó." };

  // Si se edita, traer el movimiento actual (también confirma que es del hogar).
  let actual: {
    tipo: string;
    categoria_id: string | null;
    recurrente_id: string | null;
    prestamo_id: string | null;
    fecha: string;
  } | null = null;
  if (datos.id) {
    const { data } = await supabase
      .from("movimientos")
      .select("tipo, categoria_id, recurrente_id, prestamo_id, fecha")
      .eq("id", datos.id)
      .maybeSingle();
    if (!data) return { error: "Ese movimiento ya no existe." };
    actual = data;

    // Una cuota siempre es un abono, y un préstamo con cuotas sigue siendo préstamo.
    if (actual.prestamo_id && datos.tipo !== "abono") {
      return { error: "Una cuota de un préstamo siempre es un abono." };
    }
    if (actual.tipo === "prestamo" && datos.tipo !== "prestamo") {
      const { count } = await supabase
        .from("movimientos")
        .select("id", { count: "exact", head: true })
        .eq("prestamo_id", datos.id);
      if (count) return { error: "Este préstamo tiene cuotas, así que no puede cambiar de tipo." };
    }

    // Un gasto recurrente solo puede ser gasto y debe quedarse en su mes
    // (si no, generar_recurrentes lo volvería a crear).
    if (actual.recurrente_id) {
      if (datos.tipo !== "gasto") return { error: "Un gasto recurrente no puede cambiar de tipo." };
      if (periodoDe(datos.fecha) !== periodoDe(actual.fecha)) {
        return { error: "Un gasto recurrente no se puede pasar a otro mes." };
      }
    }
  }

  // La categoría debe ser del hogar y estar activa (o ser la que ya tenía).
  if (datos.categoria_id) {
    const { data: categoria } = await supabase
      .from("categorias")
      .select("id, activa")
      .eq("id", datos.categoria_id)
      .maybeSingle();
    if (!categoria || (!categoria.activa && categoria.id !== actual?.categoria_id)) {
      return { error: "Elige una categoría." };
    }
  }

  const fila = {
    tipo: datos.tipo,
    valor: datos.valor,
    descripcion: datos.descripcion,
    categoria_id: datos.categoria_id,
    pagado_por: datos.pagado_por,
    fecha: datos.fecha,
    porcentaje_pagador: datos.porcentaje_pagador,
    notas: datos.notas,
  };

  if (datos.id) {
    const { error } = await supabase.from("movimientos").update(fila).eq("id", datos.id);
    if (error) return { error: `No se pudo guardar: ${error.message}` };
  } else if (datos.tipo === "prestamo" && datos.cuotas > 1) {
    const error = await crearPrestamoConCuotas(supabase, fila, datos.cuotas);
    if (error) return { error };
  } else {
    const { error } = await supabase.from("movimientos").insert({ ...fila, estado: "confirmado" });
    if (error) return { error: `No se pudo guardar: ${error.message}` };
  }

  revalidatePath("/");
  redirect(`/?mes=${paramDePeriodo(periodoDe(datos.fecha))}`);
}

type Supabase = Awaited<ReturnType<typeof createClient>>;
type FilaMovimiento = {
  tipo: "gasto" | "prestamo" | "abono";
  valor: number;
  descripcion: string;
  categoria_id: string | null;
  pagado_por: string;
  fecha: string;
  porcentaje_pagador: number;
  notas: string | null;
};

/**
 * Crea el préstamo (confirmado) y sus cuotas: abonos pendientes, uno por mes desde
 * el mes del préstamo, pagados por quien recibió el préstamo. Las cuotas no cuentan
 * en los saldos hasta que se confirman en "Pendientes por confirmar".
 * Devuelve el mensaje de error, o undefined si todo salió bien.
 */
async function crearPrestamoConCuotas(
  supabase: Supabase,
  fila: FilaMovimiento,
  n: number,
): Promise<string | undefined> {
  const { data: deudor } = await supabase
    .from("miembros")
    .select("id")
    .neq("id", fila.pagado_por)
    .limit(1)
    .maybeSingle();
  if (!deudor) return "No se encontró a la otra persona de la casa.";

  const plan = planDeCuotas(fila.valor, n, fila.fecha);
  if (plan.length !== n) return "No se pudieron calcular las cuotas.";

  const { data: prestamo, error } = await supabase
    .from("movimientos")
    .insert({ ...fila, estado: "confirmado" })
    .select("id")
    .single();
  if (error || !prestamo) return `No se pudo guardar: ${error?.message ?? "sin respuesta"}`;

  const { error: errorCuotas } = await supabase.from("movimientos").insert(
    plan.map((c) => ({
      tipo: "abono" as const,
      estado: "pendiente" as const,
      fecha: c.fecha,
      descripcion: descripcionCuota(c.numero, n, fila.descripcion),
      valor: c.valor,
      pagado_por: deudor.id,
      porcentaje_pagador: 0,
      prestamo_id: prestamo.id,
    })),
  );
  if (errorCuotas) {
    // Sin cuotas, el préstamo no debe quedar a medias.
    await supabase.from("movimientos").delete().eq("id", prestamo.id);
    return `No se pudieron crear las cuotas: ${errorCuotas.message}`;
  }
}

/**
 * Elimina un movimiento. Si viene de un gasto recurrente no se borra
 * (generar_recurrentes lo volvería a crear): se marca como omitido.
 * Si es un préstamo con cuotas, la base borra también sus cuotas.
 */
export async function eliminarMovimiento(id: string): Promise<ResultadoMovimiento> {
  const miembro = await getMiembroActual();
  if (!miembro) return { error: "Tu usuario no está vinculado a la casa." };
  if (!z.uuid().safeParse(id).success) return { error: "Datos inválidos." };

  const supabase = await createClient();
  const { data: actual } = await supabase
    .from("movimientos")
    .select("recurrente_id, fecha")
    .eq("id", id)
    .maybeSingle();
  if (!actual) return { error: "Ese movimiento ya no existe." };

  const { error } = actual.recurrente_id
    ? await supabase.from("movimientos").update({ estado: "omitido" }).eq("id", id)
    : await supabase.from("movimientos").delete().eq("id", id);
  if (error) return { error: `No se pudo eliminar: ${error.message}` };

  revalidatePath("/");
  redirect(`/?mes=${paramDePeriodo(periodoDe(actual.fecha))}`);
}
