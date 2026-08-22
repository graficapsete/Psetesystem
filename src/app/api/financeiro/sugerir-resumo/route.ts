import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { sugerirResumoFluxoCaixa } from "@/server/services/financeiro.service";
import { sugerirResumoFinanceiroInputSchema } from "@/lib/validators/ia.schema";

export async function POST(request: NextRequest) {
  try {
    const session = await requireSession(["ADMIN", "FINANCEIRO"]);
    const body = await request.json().catch(() => ({}));
    const parsed = sugerirResumoFinanceiroInputSchema.safeParse(body ?? {});
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
    }

    const dataInicio = parsed.data.dataInicio ? new Date(parsed.data.dataInicio) : undefined;
    const dataFim = parsed.data.dataFim ? new Date(parsed.data.dataFim) : undefined;

    const resultado = await sugerirResumoFluxoCaixa(session.empresaId, dataInicio, dataFim);
    if ("erro" in resultado) {
      return NextResponse.json({ error: resultado.erro }, { status: 422 });
    }
    return NextResponse.json(resultado);
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
