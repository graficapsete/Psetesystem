import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { responderOrcamentoPublico } from "@/server/services/orcamentos.service";

const bodySchema = z.object({ aprovado: z.boolean() });

export async function POST(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const body = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });
  }
  try {
    const orcamento = await responderOrcamentoPublico(token, parsed.data.aprovado);
    return NextResponse.json({ status: orcamento.status });
  } catch (error) {
    const mensagem = error instanceof Error ? error.message : "Erro inesperado";
    return NextResponse.json({ error: mensagem }, { status: 400 });
  }
}
