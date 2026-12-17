import { NextResponse, type NextRequest } from "next/server";
import { supabaseConfigurado } from "@/lib/supabase/env";
import { updateSession } from "@/lib/supabase/proxy";

// Rutas que se pueden ver sin sesión.
const RUTAS_PUBLICAS = ["/login", "/auth/"];

function esPublica(pathname: string) {
  return RUTAS_PUBLICAS.some((r) => pathname === r || pathname.startsWith(r));
}

// En Next.js 16 el antiguo "middleware" se llama "proxy".
export async function proxy(request: NextRequest) {
  // Sin variables de Supabase no hay sesión que refrescar; la página muestra el aviso.
  if (!supabaseConfigurado) return NextResponse.next({ request });

  const { pathname, searchParams } = request.nextUrl;

  // Si el enlace del correo cae en otra ruta (por ejemplo, la raíz cuando Supabase
  // usa la "Site URL"), lo mandamos a /auth/confirm con los mismos parámetros.
  if (
    pathname !== "/auth/confirm" &&
    (searchParams.has("token_hash") || searchParams.has("code"))
  ) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/confirm";
    return NextResponse.redirect(url);
  }

  const { response, user } = await updateSession(request);

  const redirigir = (destino: URL) => {
    const redireccion = NextResponse.redirect(destino);
    // Conservar las cookies de sesión que Supabase haya refrescado.
    response.cookies.getAll().forEach((c) => redireccion.cookies.set(c));
    return redireccion;
  };

  if (!user && !esPublica(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    if (pathname !== "/") url.searchParams.set("next", pathname + request.nextUrl.search);
    return redirigir(url);
  }

  if (user && pathname === "/login") {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return redirigir(url);
  }

  return response;
}

export const config = {
  matcher: [
    // Todo menos archivos estáticos, imágenes y archivos de la PWA.
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|icons/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
