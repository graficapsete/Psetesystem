import { NextRequest, NextResponse } from "next/server";
import { getSessionContext } from "@/lib/auth/session";
import {
  obterInfoConta,
  salvarConexaoDrive,
  trocarCodigoPorTokens,
} from "@/server/services/google-drive.service";
import { COOKIE_ESTADO_DRIVE } from "../autorizar/route";

/**
 * Volta do consentimento do Google. Sempre redireciona para a tela — nunca devolve JSON,
 * porque quem chega aqui é o navegador numa navegação de topo, não um fetch.
 *
 * Por isso também não usa authErrorResponse: se a sessão morreu durante o consentimento,
 * um 401 em JSON deixaria o usuário numa página em branco; o certo é mandar pro login.
 */
function redirecionar(request: NextRequest, query: string) {
  return NextResponse.redirect(new URL(`/configuracoes/drive${query}`, request.url));
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;

  if (params.get("error")) {
    return redirecionar(request, "?erro=cancelado");
  }

  const session = await getSessionContext();
  if (!session) return NextResponse.redirect(new URL("/login", request.url));
  if (session.papel !== "ADMIN") return NextResponse.redirect(new URL("/dashboard", request.url));

  const estadoCookie = request.cookies.get(COOKIE_ESTADO_DRIVE)?.value;
  const estadoRecebido = params.get("state");
  const code = params.get("code");

  const limparCookie = (resposta: NextResponse) => {
    resposta.cookies.delete({ name: COOKIE_ESTADO_DRIVE, path: "/api/configuracoes/drive" });
    return resposta;
  };

  if (!estadoCookie || !estadoRecebido || !code) {
    return limparCookie(redirecionar(request, "?erro=estado"));
  }

  const separador = estadoCookie.indexOf(".");
  const nonceSalvo = estadoCookie.slice(0, separador);
  const empresaDoCookie = estadoCookie.slice(separador + 1);

  // Confere o nonce (CSRF) e também se a empresa ativa continua a mesma de quando o fluxo
  // começou — o usuário pode ter trocado de empresa em outra aba nesse meio tempo.
  if (nonceSalvo !== estadoRecebido || empresaDoCookie !== session.empresaId) {
    return limparCookie(redirecionar(request, "?erro=estado"));
  }

  const tokens = await trocarCodigoPorTokens(code);
  if (!tokens.success || !tokens.data) {
    console.error("[drive] Falha na troca do código OAuth:", tokens.error);
    return limparCookie(redirecionar(request, "?erro=troca"));
  }

  // Busca o e-mail da conta para exibir "conectado como ...". Se falhar, conecta mesmo assim.
  const info = await obterInfoConta({ empresaId: session.empresaId, refreshToken: tokens.data.refreshToken });

  await salvarConexaoDrive(session.empresaId, {
    refreshToken: tokens.data.refreshToken,
    contaEmail: info.success ? (info.data?.email ?? null) : null,
  });

  return limparCookie(redirecionar(request, "?ok=1"));
}
