import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, EMPRESA_ATIVA_COOKIE, verifySessionToken } from "@/lib/auth/jwt";

const PUBLIC_PATHS = ["/login", "/orcamento/", "/api/publico/", "/api/webhooks/"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (PUBLIC_PATHS.some((p) => pathname.startsWith(p)) || pathname.startsWith("/api/auth/login")) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? await verifySessionToken(token) : null;

  if (!session) {
    const loginUrl = new URL("/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  const empresaAtiva = request.cookies.get(EMPRESA_ATIVA_COOKIE)?.value;
  if (!empresaAtiva && pathname !== "/selecionar-empresa" && !pathname.startsWith("/api/auth/")) {
    const url = new URL("/selecionar-empresa", request.url);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Roda em tudo, exceto assets estáticos e do Next.js.
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
