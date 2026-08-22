import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { sugerirItensOrcamento } from "@/server/services/orcamentos.service";
import { sugerirItensOrcamentoInputSchema } from "@/lib/validators/ia.schema";

export async function POST(request: NextRequest) {
  try {
    const session = await requireSession(["ADMIN", "VENDEDOR"]);
    const body = await request.json().catch(() => null);
    const parsed = sugerirItensOrcamentoInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
    }

    const resultado = await sugerirItensOrcamento(session.empresaId, parsed.data.descricao);
    if ("erro" in resultado) {
      return NextResponse.json({ error: resultado.erro }, { status: 422 });
    }
    return NextResponse.json(resultado);
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
