import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { configuracaoDriveSchema } from "@/lib/validators/drive.schema";
import {
  atualizarConfiguracaoDrive,
  desconectarDrive,
  getConfiguracaoDriveMascarada,
  obterInfoConta,
  paraDriveConfig,
} from "@/server/services/google-drive.service";

/**
 * Monta o payload da tela: config mascarada + consumo de espaço. A cota é uma chamada ao
 * Google, então é best-effort — se falhar, a tela abre sem a barra de espaço em vez de quebrar.
 */
async function montarResposta(empresaId: string) {
  const config = await getConfiguracaoDriveMascarada(empresaId);
  if (!config.conectado) return { ...config, espaco: null };

  const driveConfig = await paraDriveConfig(empresaId);
  if (!driveConfig) return { ...config, espaco: null };

  const info = await obterInfoConta(driveConfig);
  if (!info.success || !info.data) return { ...config, espaco: null };

  return {
    ...config,
    // O e-mail vindo da API é mais confiável que o salvo no momento da conexão.
    contaEmail: info.data.email ?? config.contaEmail,
    espaco: { usadoBytes: info.data.usadoBytes, limiteBytes: info.data.limiteBytes },
  };
}

export async function GET() {
  try {
    const session = await requireSession(["ADMIN"]);
    return NextResponse.json(await montarResposta(session.empresaId));
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await requireSession(["ADMIN"]);
    const body = await request.json().catch(() => null);
    const parsed = configuracaoDriveSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
    }
    await atualizarConfiguracaoDrive(session.empresaId, parsed.data);
    return NextResponse.json(await montarResposta(session.empresaId));
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    const session = await requireSession(["ADMIN"]);
    await desconectarDrive(session.empresaId);
    return NextResponse.json(await montarResposta(session.empresaId));
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
