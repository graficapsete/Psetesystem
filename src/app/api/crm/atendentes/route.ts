import { NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { listFuncionariosParaAtribuicao } from "@/server/services/funcionarios.service";

// Rota própria (em vez de reaproveitar GET /api/funcionarios, que é ADMIN-only) porque o
// seletor de "Transferir conversa" precisa funcionar também para VENDEDOR.
export async function GET() {
  try {
    const session = await requireSession(["ADMIN", "VENDEDOR"]);
    return NextResponse.json(await listFuncionariosParaAtribuicao(session.empresaId));
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
