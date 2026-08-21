import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { getConversa } from "@/server/services/whatsapp.service";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession(["ADMIN", "VENDEDOR"]);
    const conversa = await getConversa(session.empresaId, id);
    if (!conversa) return NextResponse.json({ error: "Conversa não encontrada" }, { status: 404 });
    return NextResponse.json(conversa);
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
