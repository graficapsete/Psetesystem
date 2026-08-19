import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { removerResponsavel } from "@/server/services/pcp.service";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; funcionarioId: string }> },
) {
  try {
    const { id, funcionarioId } = await params;
    const session = await requireSession(["ADMIN", "PRODUCAO"]);
    await removerResponsavel(session.empresaId, id, funcionarioId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
