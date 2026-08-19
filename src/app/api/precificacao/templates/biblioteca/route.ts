import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { importarTemplateBiblioteca } from "@/server/services/precificacao.service";

export async function POST(request: NextRequest) {
  try {
    const session = await requireSession(["ADMIN"]);
    const body = await request.json().catch(() => null);
    const chave = typeof body?.chave === "string" ? body.chave : null;
    if (!chave) return NextResponse.json({ error: "Item de biblioteca inválido" }, { status: 400 });

    const template = await importarTemplateBiblioteca(session.empresaId, chave);
    return NextResponse.json(template, { status: 201 });
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
