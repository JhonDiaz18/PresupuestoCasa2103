import "server-only";
import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { exigirConfigSupabase } from "@/lib/supabase/env";
import type { Database } from "@/types/database";

/**
 * Cliente de Supabase para Server Components, Server Actions y Route Handlers.
 * Crea uno nuevo en cada petición (no lo guardes en una variable global).
 */
export async function createClient() {
  const cookieStore = await cookies();
  // Supabase lee la hora (Date.now()) para revisar si el token venció. Con Partial
  // Prefetching, cookies() puede resolverse durante el prerender, y Next.js no permite
  // leer la hora ahí. io() deja lo que sigue para el momento de la petición.
  // En Server Actions y Route Handlers se resuelve de inmediato.
  await io();

  return createServerClient<Database>(
    exigirConfigSupabase().supabaseUrl,
    exigirConfigSupabase().supabaseKey,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Desde un Server Component no se pueden escribir cookies.
            // No pasa nada: el proxy (src/proxy.ts) ya refresca la sesión.
          }
        },
      },
    },
  );
}
