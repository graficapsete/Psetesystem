import { notFound, redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { getOrdemProducao, materiaisBobinaDoOrcamento } from "@/server/services/pcp.service";
import { listFuncionariosParaAtribuicao } from "@/server/services/funcionarios.service";
import { listInsumos } from "@/server/services/precificacao.service";
import { OrdemProducaoDetalheClient } from "@/components/pcp/ordem-producao-detalhe-client";

export default async function OrdemProducaoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (!["ADMIN", "PRODUCAO"].includes(session.papel)) redirect("/dashboard");

  const [ordem, funcionarios, insumos] = await Promise.all([
    getOrdemProducao(session.empresaId, id),
    listFuncionariosParaAtribuicao(session.empresaId),
    listInsumos(session.empresaId),
  ]);
  if (!ordem) notFound();

  const materiaisBobina = materiaisBobinaDoOrcamento(ordem.orcamento.itens);

  return (
    <OrdemProducaoDetalheClient
      ordem={{
        id: ordem.id,
        numero: ordem.numero,
        colunaId: ordem.colunaId,
        colunas: ordem.board.colunas.map((c) => ({ id: c.id, nome: c.nome, cor: c.cor, ordem: c.ordem })),
        prioridade: ordem.prioridade,
        prazoEntrega: ordem.prazoEntrega ? ordem.prazoEntrega.toISOString() : null,
        observacoes: ordem.observacoes,
        criadoEm: ordem.criadoEm.toISOString(),
        concluidoEm: ordem.concluidoEm ? ordem.concluidoEm.toISOString() : null,
        orcamento: {
          numero: ordem.orcamento.numero,
          totalCentavos: ordem.orcamento.totalCentavos,
          cliente: ordem.orcamento.cliente,
          formaPagamento: ordem.orcamento.formaPagamentoRef?.nome ?? ordem.orcamento.formaPagamento ?? null,
          itens: ordem.orcamento.itens.map((i) => ({
            id: i.id,
            descricao: i.descricao,
            quantidade: i.quantidade,
          })),
        },
        materiaisBobina,
        etapas: ordem.etapas.map((e) => ({
          id: e.id,
          descricao: e.descricao,
          concluida: e.concluida,
          ordem: e.ordem,
          concluidaEm: e.concluidaEm ? e.concluidaEm.toISOString() : null,
          tempoPlanejadoMinutos: e.tempoPlanejadoMinutos,
          apontamentos: e.apontamentos.map((a) => ({
            id: a.id,
            inicio: a.inicio.toISOString(),
            fim: a.fim ? a.fim.toISOString() : null,
            funcionario: a.funcionario,
          })),
        })),
        responsaveis: ordem.responsaveis.map((r) => ({ funcionario: r.funcionario })),
        arquivos: ordem.arquivos.map((a) => ({
          id: a.id,
          nomeArquivo: a.nomeArquivo,
          mimeType: a.mimeType,
          tamanhoBytes: a.tamanhoBytes,
          criadoEm: a.criadoEm.toISOString(),
          enviadoPor: a.enviadoPor,
        })),
      }}
      funcionarios={funcionarios}
      insumos={insumos.map((i) => ({
        id: i.id,
        nome: i.nome,
        unidadeMedida: i.unidadeMedida,
      }))}
    />
  );
}
