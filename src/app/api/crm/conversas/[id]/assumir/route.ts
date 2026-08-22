import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { assumirConversa } from "@/server/services/whatsapp.service";
import { getFuncionarioIdDoUsuario } from "@/server/services/pcp.service";

export async function POST(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession(["ADMIN", "VENDEDOR"]);
    const funcionarioId = await getFuncionarioIdDoUsuario(session.empresaId, session.usuario.id);
    if (!funcionarioId) {
      return NextResponse.json({ error: "Seu usuário não está vinculado a um funcionário" }, { status: 400 });
    }
    return NextResponse.json(await assumirConversa(session.empresaId, id, funcionarioId));
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
