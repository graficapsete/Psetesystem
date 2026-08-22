import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { configuracaoIASchema } from "@/lib/validators/ia.schema";
import { getConfiguracaoIAMascarada, atualizarConfiguracaoIA } from "@/server/services/openai.service";

export async function GET() {
  try {
    const session = await requireSession(["ADMIN"]);
    return NextResponse.json(await getConfiguracaoIAMascarada(session.empresaId));
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await requireSession(["ADMIN"]);
    const body = await request.json().catch(() => null);
    const parsed = configuracaoIASchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
    }
    await atualizarConfiguracaoIA(session.empresaId, parsed.data);
    return NextResponse.json(await getConfiguracaoIAMascarada(session.empresaId));
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
