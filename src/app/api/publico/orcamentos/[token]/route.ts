import { NextRequest, NextResponse } from "next/server";
import { getOrcamentoPorTokenPublico } from "@/server/services/orcamentos.service";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const orcamento = await getOrcamentoPorTokenPublico(token);
  if (!orcamento) {
    return NextResponse.json({ error: "Orçamento não encontrado" }, { status: 404 });
  }
  return NextResponse.json(orcamento);
}
