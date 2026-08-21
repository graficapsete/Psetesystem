import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { getMargemRealizadaOrdemProducao } from "@/server/services/pcp.service";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession(["ADMIN", "PRODUCAO"]);
    return NextResponse.json(await getMargemRealizadaOrdemProducao(session.empresaId, id));
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
