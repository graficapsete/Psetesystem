import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { converterEmOrdemProducao } from "@/server/services/orcamentos.service";
import { registrarEvento } from "@/server/services/auditoria.service";

export async function POST(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession(["ADMIN", "VENDEDOR"]);
    const ordemProducao = await converterEmOrdemProducao(session.empresaId, id);
    await registrarEvento({
      empresaId: session.empresaId,
      usuarioId: session.usuario.id,
      usuarioNome: session.usuario.nome,
      acao: "CONVERTER",
      entidade: "Orcamento",
      entidadeId: id,
      descricao: `Converteu o orçamento em Ordem de Produção #${ordemProducao.numero}`,
    });
    return NextResponse.json(ordemProducao, { status: 201 });
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
