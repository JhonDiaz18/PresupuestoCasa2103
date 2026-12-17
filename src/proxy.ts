import { NextResponse, type NextRequest } from "next/server";
import { supabaseConfigurado } from "@/lib/supabase/env";
import { updateSession } from "@/lib/supabase/proxy";

// En Next.js 16 el antiguo "middleware" se llama "proxy".
export async function proxy(request: NextRequest) {
  // Sin variables de Supabase no hay sesión que refrescar; la página muestra el aviso.
  if (!supabaseConfigurado) return NextResponse.next({ request });

  const { response } = await updateSession(request);
  return response;
}

export const config = {
  matcher: [
    // Todo menos archivos estáticos, imágenes y archivos de la PWA.
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|icons/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
