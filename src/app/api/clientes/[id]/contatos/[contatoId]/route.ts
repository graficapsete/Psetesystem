import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { removeContato } from "@/server/services/clientes.service";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; contatoId: string }> },
) {
  try {
    const { id, contatoId } = await params;
    const session = await requireSession(["ADMIN", "VENDEDOR"]);
    await removeContato(session.empresaId, id, contatoId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
