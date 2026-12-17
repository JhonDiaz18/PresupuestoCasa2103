"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export type EstadoLogin = {
  paso: "correo" | "codigo";
  email: string;
  error?: string;
  aviso?: string;
};

const esquemaCorreo = z.string().trim().toLowerCase().email("Escribe un correo válido.");
const esquemaCodigo = z
  .string()
  .trim()
  .regex(/^\d{6,10}$/, "El código tiene solo números (6 dígitos o más).");

/** Traduce los errores más comunes de Supabase Auth. */
function traducirError(mensaje: string): string {
  const m = mensaje.toLowerCase();
  if (m.includes("signups not allowed") || m.includes("user not found"))
    return "Este correo no está registrado en la casa.";
  if (m.includes("not authorized"))
    return "Supabase no puede enviar correos a esta dirección todavía (revisa la configuración de correo en Supabase).";
  if (m.includes("rate limit"))
    return "Se alcanzó el límite de correos por hora. Espera un rato e inténtalo de nuevo.";
  const segundos = m.match(/after (\d+) seconds?/);
  if (segundos) return `Por seguridad, espera ${segundos[1]} segundos antes de pedir otro correo.`;
  if (m.includes("expired") || m.includes("invalid"))
    return "El código no es válido o ya venció. Pide uno nuevo.";
  return `No se pudo completar: ${mensaje}`;
}

async function origen() {
  const h = await headers();
  const origin = h.get("origin");
  if (origin) return origin;
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/** Paso 1: envía el correo con el enlace y el código. */
export async function enviarCorreo(
  _prev: EstadoLogin,
  formData: FormData,
): Promise<EstadoLogin> {
  const email = String(formData.get("email") ?? "");
  const parsed = esquemaCorreo.safeParse(email);
  if (!parsed.success) {
    return { paso: "correo", email, error: parsed.error.issues[0].message };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data,
    options: {
      // Los registros públicos están desactivados: solo entran los correos invitados.
      shouldCreateUser: false,
      emailRedirectTo: `${await origen()}/auth/confirm`,
    },
  });

  if (error) {
    return { paso: "correo", email: parsed.data, error: traducirError(error.message) };
  }
  return {
    paso: "codigo",
    email: parsed.data,
    aviso: `Te enviamos un correo a ${parsed.data}.`,
  };
}

/** Paso 2: verifica el código que llegó al correo (útil desde la app instalada). */
export async function verificarCodigo(
  prev: EstadoLogin,
  formData: FormData,
): Promise<EstadoLogin> {
  const codigo = esquemaCodigo.safeParse(String(formData.get("codigo") ?? ""));
  if (!codigo.success) {
    return { ...prev, aviso: undefined, error: codigo.error.issues[0].message };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({
    email: prev.email,
    token: codigo.data,
    type: "email",
  });
  if (error) {
    return { ...prev, aviso: undefined, error: traducirError(error.message) };
  }

  const next = String(formData.get("next") ?? "/");
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/");
}
