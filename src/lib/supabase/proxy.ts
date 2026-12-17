import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { exigirConfigSupabase } from "@/lib/supabase/env";
import type { Database } from "@/types/database";

/**
 * Refresca la sesión de Supabase en cada petición y devuelve la respuesta
 * con las cookies actualizadas, junto con el usuario (o null).
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    exigirConfigSupabase().supabaseUrl,
    exigirConfigSupabase().supabaseKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
          Object.entries(headers ?? {}).forEach(([key, value]) =>
            response.headers.set(key, value),
          );
        },
      },
    },
  );

  // Importante: no pongas código entre createServerClient y getClaims().
  // getClaims() valida el JWT y refresca el token si está vencido.
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims ?? null;

  return { response, user };
}
