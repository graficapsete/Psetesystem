import { prisma } from "@/lib/prisma";

export async function relatorioFinanceiro(empresaId: string) {
  const [entradas, saidas, custosFixos, contasReceberAtrasadas, contasPagarAtrasadas] = await Promise.all([
    prisma.lancamentoCaixa.aggregate({
      where: { empresaId, tipo: "ENTRADA" },
      _sum: { valorCentavos: true },
    }),
    prisma.lancamentoCaixa.aggregate({
      where: { empresaId, tipo: "SAIDA" },
      _sum: { valorCentavos: true },
    }),
    prisma.custoFixo.aggregate({
      where: { empresaId, ativo: true },
      _sum: { valorMensalCentavos: true },
    }),
    prisma.contaReceber.findMany({
      where: { empresaId, status: { not: "PAGO" }, dataVencimento: { lt: new Date() } },
      include: { cliente: { select: { nome: true } } },
      orderBy: { dataVencimento: "asc" },
    }),
    prisma.contaPagar.findMany({
      where: { empresaId, status: { not: "PAGO" }, dataVencimento: { lt: new Date() } },
      include: { fornecedor: { select: { nome: true } } },
      orderBy: { dataVencimento: "asc" },
    }),
  ]);

  const receitasCentavos = entradas._sum.valorCentavos ?? 0;
  const despesasCentavos = saidas._sum.valorCentavos ?? 0;

  return {
    receitasCentavos,
    despesasCentavos,
    lucroCentavos: receitasCentavos - despesasCentavos,
    custosFixosMensaisCentavos: custosFixos._sum.valorMensalCentavos ?? 0,
    inadimplencia: {
      contas: contasReceberAtrasadas,
      totalCentavos: contasReceberAtrasadas.reduce((s, c) => s + c.valorCentavos, 0),
    },
    contasPagarAtrasadas: {
      contas: contasPagarAtrasadas,
      totalCentavos: contasPagarAtrasadas.reduce((s, c) => s + c.valorCentavos, 0),
    },
  };
}

export async function relatorioVendas(empresaId: string) {
  const orcamentos = await prisma.orcamento.findMany({
    where: { empresaId, status: { in: ["APROVADO", "CONVERTIDO"] } },
    include: {
      cliente: { select: { nome: true } },
      vendedor: { select: { id: true, nome: true } },
    },
  });

  const porVendedor = new Map<string, { nome: string; totalVendidoCentavos: number; comissaoCentavos: number; qtd: number }>();
  const porCliente = new Map<string, { nome: string; totalCentavos: number; qtd: number }>();

  for (const o of orcamentos) {
    const v = porVendedor.get(o.vendedorId) ?? {
      nome: o.vendedor.nome,
      totalVendidoCentavos: 0,
      comissaoCentavos: 0,
      qtd: 0,
    };
    v.totalVendidoCentavos += o.totalCentavos;
    v.comissaoCentavos += Math.round(o.totalCentavos * o.comissaoPercentual);
    v.qtd += 1;
    porVendedor.set(o.vendedorId, v);

    const c = porCliente.get(o.clienteId) ?? { nome: o.cliente.nome, totalCentavos: 0, qtd: 0 };
    c.totalCentavos += o.totalCentavos;
    c.qtd += 1;
    porCliente.set(o.clienteId, c);
  }

  return {
    porVendedor: Array.from(porVendedor.values()).sort((a, b) => b.totalVendidoCentavos - a.totalVendidoCentavos),
    porCliente: Array.from(porCliente.values()).sort((a, b) => b.totalCentavos - a.totalCentavos),
    totalGeralCentavos: orcamentos.reduce((s, o) => s + o.totalCentavos, 0),
  };
}

export async function relatorioProducao(empresaId: string) {
  const [ordens, colunas] = await Promise.all([
    prisma.ordemProducao.findMany({
      where: { empresaId },
      select: { id: true, colunaId: true, criadoEm: true, concluidoEm: true, prioridade: true },
    }),
    prisma.kanbanColuna.findMany({
      where: { board: { empresaId, tipo: "PCP" } },
      orderBy: { ordem: "asc" },
    }),
  ]);

  const porColuna = colunas.map((col) => ({
    coluna: col.nome,
    quantidade: ordens.filter((o) => o.colunaId === col.id).length,
  }));

  const concluidas = ordens.filter((o) => o.concluidoEm);
  const tempoMedioDias =
    concluidas.length > 0
      ? concluidas.reduce((s, o) => s + (o.concluidoEm!.getTime() - o.criadoEm.getTime()), 0) /
        concluidas.length /
        (1000 * 60 * 60 * 24)
      : 0;

  return {
    totalOrdens: ordens.length,
    concluidas: concluidas.length,
    porColuna,
    tempoMedioDias: Math.round(tempoMedioDias * 10) / 10,
  };
}

export async function relatorioPrecificacao(empresaId: string) {
  const itens = await prisma.orcamentoItem.findMany({
    where: { orcamento: { empresaId, status: { in: ["APROVADO", "CONVERTIDO"] } } },
    include: { produtoTemplate: { select: { nome: true } } },
  });

  const porProduto = new Map<
    string,
    { nome: string; custoTotalCentavos: number; precoTotalCentavos: number; qtd: number }
  >();

  for (const item of itens) {
    const chave = item.produtoTemplate?.nome ?? "Sem template";
    const p = porProduto.get(chave) ?? { nome: chave, custoTotalCentavos: 0, precoTotalCentavos: 0, qtd: 0 };
    p.custoTotalCentavos += item.custoTotalCentavos;
    p.precoTotalCentavos += item.precoTotalCentavos;
    p.qtd += 1;
    porProduto.set(chave, p);
  }

  return Array.from(porProduto.values())
    .map((p) => ({
      ...p,
      margemRealizadaPercentual:
        p.precoTotalCentavos > 0 ? 1 - p.custoTotalCentavos / p.precoTotalCentavos : 0,
    }))
    .sort((a, b) => b.precoTotalCentavos - a.precoTotalCentavos);
}
