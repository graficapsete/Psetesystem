import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { getOrdemProducao, materiaisBobinaDoOrcamento } from "@/server/services/pcp.service";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession(["ADMIN", "PRODUCAO"]);
    const ordem = await getOrdemProducao(session.empresaId, id);
    if (!ordem) return NextResponse.json({ error: "Ordem não encontrada" }, { status: 404 });
    return NextResponse.json({
      ...ordem,
      materiaisBobina: materiaisBobinaDoOrcamento(ordem.orcamento.itens),
    });
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
