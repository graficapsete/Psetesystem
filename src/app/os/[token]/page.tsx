import { notFound } from "next/navigation";
import { getOrdemProducaoPorTokenPublico } from "@/server/services/pcp.service";
import { listFuncionariosParaAtribuicao } from "@/server/services/funcionarios.service";
import { OsPublicaClient } from "@/components/pcp/os-publica-client";

export default async function OsPublicaPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const ordem = await getOrdemProducaoPorTokenPublico(token);
  if (!ordem) notFound();

  const funcionarios = await listFuncionariosParaAtribuicao(ordem.empresaId);

  return (
    <OsPublicaClient
      token={token}
      dados={{
        numero: ordem.numero,
        empresaNome: ordem.empresa.nomeFantasia,
        clienteNome: ordem.orcamento.cliente.nome,
        orcamentoNumero: ordem.orcamento.numero,
        colunaAtualId: ordem.coluna.id,
        colunaAtualNome: ordem.coluna.nome,
        colunas: ordem.board.colunas,
        funcionarios,
      }}
    />
  );
}
