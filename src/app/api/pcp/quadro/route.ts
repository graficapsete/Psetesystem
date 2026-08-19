import { NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { getQuadroPCP } from "@/server/services/pcp.service";

export async function GET() {
  try {
    const session = await requireSession(["ADMIN", "PRODUCAO"]);
    const board = await getQuadroPCP(session.empresaId);
    if (!board) return NextResponse.json({ error: "Quadro não encontrado" }, { status: 404 });
    return NextResponse.json(board);
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
