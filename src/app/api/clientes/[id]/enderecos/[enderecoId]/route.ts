import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { removeEndereco } from "@/server/services/clientes.service";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; enderecoId: string }> },
) {
  try {
    const { id, enderecoId } = await params;
    const session = await requireSession(["ADMIN", "VENDEDOR"]);
    await removeEndereco(session.empresaId, id, enderecoId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
