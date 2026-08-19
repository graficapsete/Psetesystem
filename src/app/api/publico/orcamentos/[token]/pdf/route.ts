import { NextRequest, NextResponse } from "next/server";
import { getOrcamentoPorTokenPublico } from "@/server/services/orcamentos.service";
import { renderOrcamentoPdf } from "@/lib/pdf/render";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const orcamento = await getOrcamentoPorTokenPublico(token);
  if (!orcamento) {
    return NextResponse.json({ error: "Orçamento não encontrado" }, { status: 404 });
  }

  const buffer = await renderOrcamentoPdf(orcamento);
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="orcamento-${orcamento.numero}.pdf"`,
    },
  });
}
