import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { resumoFluxoCaixa } from "@/server/services/financeiro.service";

export async function GET(request: NextRequest) {
  try {
    const session = await requireSession(["ADMIN", "FINANCEIRO"]);
    const { searchParams } = new URL(request.url);
    const dataInicio = searchParams.get("dataInicio");
    const dataFim = searchParams.get("dataFim");
    const resumo = await resumoFluxoCaixa(
      session.empresaId,
      dataInicio ? new Date(dataInicio) : undefined,
      dataFim ? new Date(dataFim) : undefined,
    );
    return NextResponse.json(resumo);
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
