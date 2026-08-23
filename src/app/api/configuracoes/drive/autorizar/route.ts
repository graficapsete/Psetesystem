import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { credenciaisOAuthConfiguradas, montarUrlAutorizacao } from "@/server/services/google-drive.service";

export const COOKIE_ESTADO_DRIVE = "drive_oauth_state";

/**
 * Início do fluxo OAuth: gera o nonce anti-CSRF, guarda em cookie httpOnly e manda o
 * navegador pro Google. O nonce vai junto do empresaId no cookie para o callback conseguir
 * detectar troca de empresa em outra aba no meio do consentimento.
 *
 * Guardar o estado em cookie e não em tabela evita ter que varrer registros expirados.
 */
export async function GET(_request: NextRequest) {
  try {
    const session = await requireSession(["ADMIN"]);

    if (!credenciaisOAuthConfiguradas()) {
      return NextResponse.redirect(new URL("/configuracoes/drive?erro=credenciais", _request.url));
    }

    const nonce = randomUUID();
    const url = montarUrlAutorizacao(nonce);
    if (!url) {
      return NextResponse.redirect(new URL("/configuracoes/drive?erro=credenciais", _request.url));
    }

    const resposta = NextResponse.redirect(url);
    resposta.cookies.set(COOKIE_ESTADO_DRIVE, `${nonce}.${session.empresaId}`, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/api/configuracoes/drive",
      maxAge: 600,
    });
    return resposta;
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
