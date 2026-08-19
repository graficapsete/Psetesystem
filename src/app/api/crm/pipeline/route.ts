import { NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { getPipelineCRM } from "@/server/services/crm.service";

export async function GET() {
  try {
    const session = await requireSession(["ADMIN", "VENDEDOR"]);
    const board = await getPipelineCRM(session.empresaId);
    if (!board) return NextResponse.json({ error: "Pipeline não encontrado" }, { status: 404 });
    return NextResponse.json(board);
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
