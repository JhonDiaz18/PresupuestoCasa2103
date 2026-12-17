"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getMiembroActual } from "@/lib/auth";
import { hoyBogota, periodoDe } from "@/lib/fechas";
import { createClient } from "@/lib/supabase/server";

export type ResultadoAccion = { ok?: boolean; error?: string };

/** "1.234.567" → 1234567 (solo dígitos; COP sin decimales). */
const esquemaValor = z
  .string()
  .transform((v) => Number(v.replace(/\D/g, "")))
  .refine((n) => Number.isFinite(n) && n > 0, "Escribe un valor mayor que cero.");

async function exigirMiembro() {
  const miembro = await getMiembroActual();
  if (!miembro) throw new Error("Tu usuario no está vinculado a la casa.");
  return miembro;
}

/** Verifica que el id sea de un miembro del hogar (RLS solo deja ver los de mi hogar). */
async function esMiembroDelHogar(id: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("miembros").select("id").eq("id", id).maybeSingle();
  return Boolean(data);
}

/**
 * "Saldar cuentas": crea un abono por el saldo acumulado exacto, pagado por quien debe,
 * para que el saldo quede en 0. El saldo se vuelve a leer de resumen_mes en el servidor.
 * Solo se permite en el mes actual (el abono queda con la fecha de hoy).
 */
export async function saldarCuentas(periodo: string): Promise<ResultadoAccion> {
  await exigirMiembro();
  const supabase = await createClient();
  const hoy = hoyBogota();
  if (periodo !== periodoDe(hoy)) {
    return { error: "Solo se puede saldar desde el mes actual." };
  }

  const { data, error } = await supabase.rpc("resumen_mes", { p_periodo: periodo });
  if (error) return { error: error.message };

  const deudor = (data ?? []).find((f) => Number(f.saldo_acumulado) < 0);
  const valor = deudor ? Math.round(Math.abs(Number(deudor.saldo_acumulado)) * 100) / 100 : 0;
  if (!deudor || valor <= 0) return { error: "Ya están a paz y salvo." };

  const { error: errorInsert } = await supabase.from("movimientos").insert({
    tipo: "abono",
    estado: "confirmado",
    fecha: hoy,
    descripcion: "Saldar cuentas",
    valor,
    pagado_por: deudor.miembro_id,
    porcentaje_pagador: 0,
  });
  if (errorInsert) return { error: errorInsert.message };

  revalidatePath("/");
  return { ok: true };
}

const esquemaPendiente = z.object({
  id: z.uuid(),
  accion: z.enum(["confirmar", "omitir"]),
});

/** Confirma (con valor real y quién pagó) u omite un recurrente pendiente. */
export async function resolverPendiente(
  _prev: ResultadoAccion,
  formData: FormData,
): Promise<ResultadoAccion> {
  await exigirMiembro();
  const base = esquemaPendiente.safeParse({
    id: formData.get("id"),
    accion: formData.get("accion"),
  });
  if (!base.success) return { error: "Datos inválidos." };

  const supabase = await createClient();

  if (base.data.accion === "omitir") {
    const { error } = await supabase
      .from("movimientos")
      .update({ estado: "omitido" })
      .eq("id", base.data.id)
      .eq("estado", "pendiente");
    if (error) return { error: error.message };
    revalidatePath("/");
    return { ok: true };
  }

  const valor = esquemaValor.safeParse(String(formData.get("valor") ?? ""));
  if (!valor.success) return { error: valor.error.issues[0].message };
  const pagadoPor = z.uuid().safeParse(formData.get("pagado_por"));
  if (!pagadoPor.success || !(await esMiembroDelHogar(pagadoPor.data))) {
    return { error: "Elige quién pagó." };
  }

  const { error } = await supabase
    .from("movimientos")
    .update({ estado: "confirmado", valor: valor.data, pagado_por: pagadoPor.data })
    .eq("id", base.data.id)
    .eq("estado", "pendiente");
  if (error) return { error: error.message };

  revalidatePath("/");
  return { ok: true };
}

/** Devuelve un recurrente omitido a pendiente (por si se omitió por error). */
export async function restaurarOmitido(id: string): Promise<ResultadoAccion> {
  await exigirMiembro();
  if (!z.uuid().safeParse(id).success) return { error: "Datos inválidos." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("movimientos")
    .update({ estado: "pendiente" })
    .eq("id", id)
    .eq("estado", "omitido");
  if (error) return { error: error.message };
  revalidatePath("/");
  return { ok: true };
}
