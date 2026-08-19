import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { getOrcamento } from "@/server/services/orcamentos.service";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession();
    const orcamento = await getOrcamento(session.empresaId, id);
    if (!orcamento) return NextResponse.json({ error: "Orçamento não encontrado" }, { status: 404 });
    return NextResponse.json(orcamento);
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
