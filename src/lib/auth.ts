import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type MiembroActual = {
  id: string;
  nombre: string;
  email: string;
  hogarId: string;
};

/**
 * Devuelve el miembro del hogar que tiene la sesión iniciada.
 * - Sin sesión: redirige a /login.
 * - Con sesión pero sin registro en "miembros": devuelve null.
 * Se memoriza por petición, así que se puede llamar desde varios componentes.
 */
export const getMiembroActual = cache(async (): Promise<MiembroActual | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/login");

  const { data: miembro } = await supabase
    .from("miembros")
    .select("id, nombre, email, hogar_id")
    .eq("user_id", userId)
    .maybeSingle();

  if (!miembro) return null;
  return {
    id: miembro.id,
    nombre: miembro.nombre,
    email: miembro.email,
    hogarId: miembro.hogar_id,
  };
});
