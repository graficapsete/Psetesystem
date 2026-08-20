import { prisma } from "@/lib/prisma";
import { periodoParaIntervalo } from "@/server/services/dashboard.service";
import type { PeriodoDashboard } from "@/lib/dashboard-periodos";

/**
 * Agregado "de relance" combinando financeiro, vendas, produção e logística
 * num único período — pensado para leitura rápida (visão executiva), diferente
 * dos relatórios detalhados em /relatorios/{financeiro,vendas,producao,precificacao}
 * que servem para investigação linha a linha e export CSV.
 */
export async function getRelatorioGerencial(empresaId: string, periodo: PeriodoDashboard = "mes_atual") {
  const { inicio, fim } = periodoParaIntervalo(periodo);
  const agora = new Date();

  const [
    lancamentos,
    custosFixos,
    orcamentosPeriodo,
    contasReceberAtrasadas,
    contasPagarAtrasadas,
    ordens,
    colunas,
    comissoesPendentes,
    materiais,
    entregasAbertas,
    notasFiscaisPeriodo,
  ] = await Promise.all([
    prisma.lancamentoCaixa.findMany({ where: { empresaId, data: { gte: inicio, lte: fim } } }),
    prisma.custoFixo.aggregate({ where: { empresaId, ativo: true }, _sum: { valorMensalCentavos: true } }),
    prisma.orcamento.findMany({
      where: { empresaId, criadoEm: { gte: inicio, lte: fim } },
      select: { status: true, totalCentavos: true, vendedorId: true, vendedor: { select: { nome: true } } },
    }),
    prisma.contaReceber.findMany({ where: { empresaId, status: { not: "PAGO" }, dataVencimento: { lt: agora } } }),
    prisma.contaPagar.findMany({ where: { empresaId, status: { not: "PAGO" }, dataVencimento: { lt: agora } } }),
    prisma.ordemProducao.findMany({
      where: { empresaId },
      select: { colunaId: true, criadoEm: true, concluidoEm: true },
    }),
    prisma.kanbanColuna.findMany({ where: { board: { empresaId, tipo: "PCP" } }, orderBy: { ordem: "asc" } }),
    prisma.contaPagar.findMany({ where: { empresaId, categoria: "Comissão", status: "PENDENTE" } }),
    prisma.insumo.findMany({ where: { empresaId, ativo: true } }),
    prisma.entrega.findMany({ where: { empresaId, status: { not: "ENTREGUE" } } }),
    prisma.notaFiscal.findMany({ where: { empresaId, dataEmissao: { gte: inicio, lte: fim }, status: "EMITIDA" } }),
  ]);

  // ---- DRE gerencial ----
  const receitasCentavos = lancamentos.filter((l) => l.tipo === "ENTRADA").reduce((s, l) => s + l.valorCentavos, 0);
  const despesasCentavos = lancamentos.filter((l) => l.tipo === "SAIDA").reduce((s, l) => s + l.valorCentavos, 0);
  const custosFixosMensaisCentavos = custosFixos._sum.valorMensalCentavos ?? 0;
  const resultadoCentavos = receitasCentavos - despesasCentavos;
  const margemPercentual = receitasCentavos > 0 ? resultadoCentavos / receitasCentavos : 0;

  // ---- Vendas / conversão ----
  const aprovadosOuConvertidos = orcamentosPeriodo.filter((o) => o.status === "APROVADO" || o.status === "CONVERTIDO");
  const enviados = orcamentosPeriodo.filter((o) => o.status !== "RASCUNHO");
  const totalVendidoCentavos = aprovadosOuConvertidos.reduce((s, o) => s + o.totalCentavos, 0);
  const ticketMedioCentavos =
    aprovadosOuConvertidos.length > 0 ? Math.round(totalVendidoCentavos / aprovadosOuConvertidos.length) : 0;
  const taxaConversao = enviados.length > 0 ? aprovadosOuConvertidos.length / enviados.length : 0;

  const porVendedor = new Map<string, { nome: string; totalCentavos: number; qtd: number }>();
  for (const o of aprovadosOuConvertidos) {
    const v = porVendedor.get(o.vendedorId) ?? { nome: o.vendedor.nome, totalCentavos: 0, qtd: 0 };
    v.totalCentavos += o.totalCentavos;
    v.qtd += 1;
    porVendedor.set(o.vendedorId, v);
  }
  const rankingVendedores = [...porVendedor.values()].sort((a, b) => b.totalCentavos - a.totalCentavos).slice(0, 5);

  // ---- Produção ----
  const porColuna = colunas.map((c) => ({
    nome: c.nome,
    quantidade: ordens.filter((o) => o.colunaId === c.id).length,
  }));
  const gargalo =
    porColuna.length > 0 ? porColuna.reduce((max, c) => (c.quantidade > max.quantidade ? c : max), porColuna[0]) : null;
  const concluidas = ordens.filter((o) => o.concluidoEm);
  const tempoMedioDias =
    concluidas.length > 0
      ? concluidas.reduce((s, o) => s + (o.concluidoEm!.getTime() - o.criadoEm.getTime()), 0) /
        concluidas.length /
        (1000 * 60 * 60 * 24)
      : 0;

  // ---- Estoque crítico ----
  const estoqueCriticoQtd = materiais.filter(
    (m) => m.estoqueAtual !== null && m.estoqueMinimo !== null && m.estoqueAtual <= m.estoqueMinimo,
  ).length;

  return {
    periodo,
    dre: { receitasCentavos, despesasCentavos, custosFixosMensaisCentavos, resultadoCentavos, margemPercentual },
    vendas: {
      totalVendidoCentavos,
      qtdVendas: aprovadosOuConvertidos.length,
      ticketMedioCentavos,
      taxaConversao,
      rankingVendedores,
    },
    inadimplencia: {
      receberTotalCentavos: contasReceberAtrasadas.reduce((s, c) => s + c.valorCentavos, 0),
      receberQtd: contasReceberAtrasadas.length,
      pagarTotalCentavos: contasPagarAtrasadas.reduce((s, c) => s + c.valorCentavos, 0),
      pagarQtd: contasPagarAtrasadas.length,
    },
    producao: {
      porColuna,
      gargalo,
      tempoMedioDias: Math.round(tempoMedioDias * 10) / 10,
      totalOrdensAtivas: ordens.filter((o) => !o.concluidoEm).length,
    },
    comissoesPendentes: {
      totalCentavos: comissoesPendentes.reduce((s, c) => s + c.valorCentavos, 0),
      qtd: comissoesPendentes.length,
    },
    estoqueCriticoQtd,
    entregasPendentes: {
      aguardando: entregasAbertas.filter((e) => e.status === "AGUARDANDO").length,
      saiu: entregasAbertas.filter((e) => e.status === "SAIU_PARA_ENTREGA").length,
    },
    notasFiscaisPeriodo: {
      qtd: notasFiscaisPeriodo.length,
      totalCentavos: notasFiscaisPeriodo.reduce((s, n) => s + n.valorCentavos, 0),
    },
  };
}

export type RelatorioGerencial = Awaited<ReturnType<typeof getRelatorioGerencial>>;
