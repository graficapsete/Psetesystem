import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { removeFaixaPreco } from "@/server/services/precificacao.service";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; faixaId: string }> },
) {
  try {
    const { id, faixaId } = await params;
    const session = await requireSession(["ADMIN"]);
    await removeFaixaPreco(session.empresaId, id, faixaId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
