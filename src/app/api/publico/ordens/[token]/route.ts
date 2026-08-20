import { NextRequest, NextResponse } from "next/server";
import { getOrdemProducaoPorTokenPublico } from "@/server/services/pcp.service";
import { listFuncionariosParaAtribuicao } from "@/server/services/funcionarios.service";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const ordem = await getOrdemProducaoPorTokenPublico(token);
  if (!ordem) return NextResponse.json({ error: "Ordem de produção não encontrada" }, { status: 404 });

  const funcionarios = await listFuncionariosParaAtribuicao(ordem.empresaId);

  return NextResponse.json({
    numero: ordem.numero,
    empresaNome: ordem.empresa.nomeFantasia,
    clienteNome: ordem.orcamento.cliente.nome,
    orcamentoNumero: ordem.orcamento.numero,
    colunaAtualId: ordem.coluna.id,
    colunaAtualNome: ordem.coluna.nome,
    colunas: ordem.board.colunas,
    funcionarios,
  });
}
