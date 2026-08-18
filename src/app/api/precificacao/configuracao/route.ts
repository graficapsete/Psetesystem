import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { configuracaoPrecificacaoSchema } from "@/lib/validators/precificacao.schema";
import {
  getConfiguracaoPrecificacao,
  updateConfiguracaoPrecificacao,
} from "@/server/services/precificacao.service";

export async function GET() {
  try {
    const session = await requireSession();
    return NextResponse.json(await getConfiguracaoPrecificacao(session.empresaId));
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await requireSession(["ADMIN"]);
    const body = await request.json().catch(() => null);
    const parsed = configuracaoPrecificacaoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
    }
    return NextResponse.json(await updateConfiguracaoPrecificacao(session.empresaId, parsed.data));
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
