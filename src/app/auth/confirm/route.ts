import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Destino del enlace del correo. Acepta los dos formatos que puede enviar Supabase:
 * - ?token_hash=...&type=email  (plantilla personalizada; funciona en cualquier dispositivo)
 * - ?code=...                    (plantilla por defecto; hay que abrirlo en el mismo navegador)
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = (searchParams.get("type") ?? "email") as EmailOtpType;
  const code = searchParams.get("code");
  const nextParam = searchParams.get("next") ?? "/";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/";

  const destino = (path: string) => new URL(path, request.nextUrl.origin);

  if (!tokenHash && !code) {
    return NextResponse.redirect(destino("/login?error=sin-codigo"));
  }

  const supabase = await createClient();
  const { error } = tokenHash
    ? await supabase.auth.verifyOtp({ type, token_hash: tokenHash })
    : await supabase.auth.exchangeCodeForSession(code!);

  if (error) {
    return NextResponse.redirect(destino("/login?error=enlace"));
  }
  return NextResponse.redirect(destino(next));
}
