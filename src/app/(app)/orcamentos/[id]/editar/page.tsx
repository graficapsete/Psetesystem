import { notFound, redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { listClientes } from "@/server/services/clientes.service";
import { listFuncionariosAtivos } from "@/server/services/funcionarios.service";
import {
  listProdutoTemplatesComComposicao,
  getConfiguracaoPrecificacao,
  getCustoFixoMensalTotal,
} from "@/server/services/precificacao.service";
import { listFormasPagamento } from "@/server/services/financeiro.service";
import { getOrcamento } from "@/server/services/orcamentos.service";
import { NovoOrcamentoClient } from "@/components/orcamentos/novo-orcamento-client";
import type { OrcamentoInput } from "@/lib/validators/orcamento.schema";

export default async function EditarOrcamentoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (!["ADMIN", "VENDEDOR"].includes(session.papel)) redirect("/dashboard");

  const [clientes, vendedores, templates, config, custoFixoMensalCentavos, formasPagamento, orcamento] =
    await Promise.all([
      listClientes(session.empresaId),
      listFuncionariosAtivos(session.empresaId),
      listProdutoTemplatesComComposicao(session.empresaId),
      getConfiguracaoPrecificacao(session.empresaId),
      getCustoFixoMensalTotal(session.empresaId),
      listFormasPagamento(session.empresaId),
      getOrcamento(session.empresaId, id),
    ]);

  if (!orcamento) notFound();
  // Editável em qualquer status, exceto convertido (já virou OP + contas a receber/comissão).
  if (orcamento.status === "CONVERTIDO") redirect(`/orcamentos/${id}`);

  const dadosIniciais: OrcamentoInput = {
    clienteId: orcamento.clienteId,
    vendedorId: orcamento.vendedorId,
    atendenteId: orcamento.atendenteId ?? "",
    enderecoEntregaId: orcamento.enderecoEntregaId ?? "",
    validadeDias: orcamento.validadeDias,
    observacoes: orcamento.observacoes ?? "",
    observacoesProducao: orcamento.observacoesProducao ?? "",
    observacoesFinanceiro: orcamento.observacoesFinanceiro ?? "",
    trabalho: orcamento.trabalho ?? "",
    logistica: orcamento.logistica ?? "",
    campanha: orcamento.campanha ?? "",
    formaPagamentoId: orcamento.formaPagamentoId ?? "",
    formaPagamento: orcamento.formaPagamento ?? "",
    condicoesPagamento: orcamento.condicoesPagamento ?? "",
    tipoFaturamento: orcamento.tipoFaturamento ?? "",
    margemLucro: orcamento.margemLucro,
    impostoPercentual: orcamento.impostoPercentual,
    comissaoPercentual: orcamento.comissaoPercentual,
    overheadPercentual: orcamento.overheadPercentual,
    tarifaFinanceiraPercentual: orcamento.tarifaFinanceiraPercentual,
    descontoCentavos: orcamento.descontoCentavos,
    itens: orcamento.itens.map((i) => ({
      produtoTemplateId: i.produtoTemplateId ?? "",
      descricao: i.descricao,
      quantidade: i.quantidade,
      largura: i.largura ?? undefined,
      altura: i.altura ?? undefined,
      custoManualCentavos: i.produtoTemplateId ? undefined : Math.round(i.custoMateriaisCentavos / i.quantidade),
      precoManualCentavos: i.produtoTemplateId ? undefined : i.precoUnitarioCentavos,
    })),
    comissionados: orcamento.comissionados.map((c) => ({
      funcionarioId: c.funcionarioId ?? "",
      nomeExterno: c.nomeExterno ?? "",
      tipo: c.tipo as "INTERNA" | "EXTERNA",
      percentual: c.percentual,
    })),
    custosAdicionais: orcamento.custosAdicionais.map((c) => ({
      tipo: c.tipo as "DIVERSO" | "HORA_HOMEM",
      descricao: c.descricao,
      horas: c.horas ?? undefined,
      valorHoraCentavos: c.valorHoraCentavos ?? undefined,
      valorCentavos: c.valorCentavos,
      diluirNosItens: c.diluirNosItens,
    })),
  };

  return (
    <NovoOrcamentoClient
      clientes={clientes
        .filter((c) => c.ativo)
        .map((c) => ({
          id: c.id,
          nome: c.nome,
          enderecos: c.enderecos.map((e) => ({
            id: e.id,
            logradouro: e.logradouro,
            numero: e.numero,
            bairro: e.bairro,
            cidade: e.cidade,
            uf: e.uf,
          })),
        }))}
      vendedores={vendedores}
      templates={templates}
      formasPagamento={formasPagamento
        .filter((f) => f.ativo)
        .map((f) => ({ id: f.id, nome: f.nome, tarifaFinanceiraPercentual: f.tarifaFinanceiraPercentual }))}
      configPadrao={{
        margemLucro: config.margemLucroPadrao,
        impostoPercentual: config.impostoPercentualPadrao,
        comissaoPercentual: config.comissaoVendedorPadrao,
        overheadPercentual: config.overheadPercentual,
        tarifaFinanceiraPercentual: config.tarifaFinanceiraPercentual,
      }}
      custoFixoMensalCentavos={custoFixoMensalCentavos}
      edicao={{ orcamentoId: orcamento.id, numero: orcamento.numero, dadosIniciais }}
    />
  );
}
