import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { configuracaoWhatsAppSchema } from "@/lib/validators/whatsapp.schema";
import { getConfiguracaoWhatsApp, atualizarConfiguracaoWhatsApp } from "@/server/services/whatsapp.service";

export async function GET() {
  try {
    const session = await requireSession(["ADMIN"]);
    return NextResponse.json(await getConfiguracaoWhatsApp(session.empresaId));
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await requireSession(["ADMIN"]);
    const body = await request.json().catch(() => null);
    const parsed = configuracaoWhatsAppSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
    }
    return NextResponse.json(await atualizarConfiguracaoWhatsApp(session.empresaId, parsed.data));
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
