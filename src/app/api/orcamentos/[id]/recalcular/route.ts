import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { recalcularOrcamento } from "@/server/services/orcamentos.service";
import { registrarEvento } from "@/server/services/auditoria.service";
import { formatCentavos } from "@/lib/utils";

export async function POST(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession(["ADMIN", "VENDEDOR"]);
    const resultado = await recalcularOrcamento(session.empresaId, id, session.papel);
    await registrarEvento({
      empresaId: session.empresaId,
      usuarioId: session.usuario.id,
      usuarioNome: session.usuario.nome,
      acao: "ATUALIZAR",
      entidade: "Orcamento",
      entidadeId: resultado.orcamento.id,
      descricao: `Recalculou o orçamento #${resultado.orcamento.numero} com custos atuais (${resultado.diff.itensAlteradosCount} item(ns) alterado(s), total de ${formatCentavos(resultado.diff.totalAntesCentavos)} para ${formatCentavos(resultado.diff.totalDepoisCentavos)})`,
    });
    return NextResponse.json(resultado);
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
