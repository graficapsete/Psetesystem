import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { getOrcamentoParaPdf } from "@/server/services/orcamentos.service";
import { renderOrcamentoPdf } from "@/lib/pdf/render";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession();
    const orcamento = await getOrcamentoParaPdf(session.empresaId, id);
    if (!orcamento) return NextResponse.json({ error: "Orçamento não encontrado" }, { status: 404 });

    const buffer = await renderOrcamentoPdf(orcamento);
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="orcamento-${orcamento.numero}.pdf"`,
      },
    });
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
