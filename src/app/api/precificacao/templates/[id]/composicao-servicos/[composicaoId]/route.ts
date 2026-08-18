import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { removeComposicaoServico } from "@/server/services/precificacao.service";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; composicaoId: string }> },
) {
  try {
    const { id, composicaoId } = await params;
    const session = await requireSession(["ADMIN"]);
    await removeComposicaoServico(session.empresaId, id, composicaoId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
