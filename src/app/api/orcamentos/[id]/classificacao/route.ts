import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { classificacaoOrcamentoSchema } from "@/lib/validators/orcamento.schema";
import { atualizarClassificacaoOrcamento } from "@/server/services/orcamentos.service";
import { registrarEvento } from "@/server/services/auditoria.service";
import { CLASSIFICACAO_LABEL } from "@/lib/orcamento-classificacao";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession(["ADMIN", "VENDEDOR"]);
    const body = await request.json().catch(() => null);
    const parsed = classificacaoOrcamentoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Classificação inválida" }, { status: 400 });
    }
    const orcamento = await atualizarClassificacaoOrcamento(session.empresaId, id, parsed.data.classificacao);
    await registrarEvento({
      empresaId: session.empresaId,
      usuarioId: session.usuario.id,
      usuarioNome: session.usuario.nome,
      acao: "ATUALIZAR",
      entidade: "Orcamento",
      entidadeId: orcamento.id,
      descricao: `Classificou o orçamento #${orcamento.numero} como "${CLASSIFICACAO_LABEL[parsed.data.classificacao]}"`,
    });
    return NextResponse.json(orcamento);
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
