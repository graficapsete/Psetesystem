import { prisma } from "@/lib/prisma";

function inicioFimDoMes(data = new Date()) {
  const inicio = new Date(data.getFullYear(), data.getMonth(), 1);
  const fim = new Date(data.getFullYear(), data.getMonth() + 1, 0, 23, 59, 59, 999);
  return { inicio, fim };
}

export async function getDashboard(empresaId: string) {
  const agora = new Date();
  const { inicio: inicioMes, fim: fimMes } = inicioFimDoMes(agora);
  const em7Dias = new Date(agora.getTime() + 7 * 24 * 60 * 60 * 1000);
  const ha30Dias = new Date(agora.getTime() - 30 * 24 * 60 * 60 * 1000);

  const [
    faturamentoMes,
    despesasMes,
    orcamentosPendentes,
    contasReceberAVencer,
    contasPagarAVencer,
    contasReceberAtrasadas,
    contasPagarAtrasadas,
    ordensEmAberto,
    ordensPorColuna,
    lancamentosRecentes,
    ultimosOrcamentos,
  ] = await Promise.all([
    prisma.lancamentoCaixa.aggregate({
      where: { empresaId, tipo: "ENTRADA", data: { gte: inicioMes, lte: fimMes } },
      _sum: { valorCentavos: true },
    }),
    prisma.lancamentoCaixa.aggregate({
      where: { empresaId, tipo: "SAIDA", data: { gte: inicioMes, lte: fimMes } },
      _sum: { valorCentavos: true },
    }),
    prisma.orcamento.aggregate({
      where: { empresaId, status: "ENVIADO" },
      _sum: { totalCentavos: true },
      _count: true,
    }),
    prisma.contaReceber.aggregate({
      where: { empresaId, status: { not: "PAGO" }, dataVencimento: { gte: agora, lte: em7Dias } },
      _sum: { valorCentavos: true },
      _count: true,
    }),
    prisma.contaPagar.aggregate({
      where: { empresaId, status: { not: "PAGO" }, dataVencimento: { gte: agora, lte: em7Dias } },
      _sum: { valorCentavos: true },
      _count: true,
    }),
    prisma.contaReceber.aggregate({
      where: { empresaId, status: { not: "PAGO" }, dataVencimento: { lt: agora } },
      _sum: { valorCentavos: true },
      _count: true,
    }),
    prisma.contaPagar.aggregate({
      where: { empresaId, status: { not: "PAGO" }, dataVencimento: { lt: agora } },
      _sum: { valorCentavos: true },
      _count: true,
    }),
    prisma.ordemProducao.count({ where: { empresaId, concluidoEm: null } }),
    prisma.kanbanColuna.findMany({
      where: { board: { empresaId, tipo: "PCP" } },
      orderBy: { ordem: "asc" },
      include: { _count: { select: { ordensProducao: true } } },
    }),
    prisma.lancamentoCaixa.findMany({
      where: { empresaId, data: { gte: ha30Dias } },
      orderBy: { data: "asc" },
    }),
    prisma.orcamento.findMany({
      where: { empresaId },
      orderBy: { criadoEm: "desc" },
      take: 5,
      include: { cliente: { select: { nome: true } } },
    }),
  ]);

  const porDiaMap = new Map<string, { entradas: number; saidas: number }>();
  for (const l of lancamentosRecentes) {
    const chave = l.data.toISOString().slice(0, 10);
    const atual = porDiaMap.get(chave) ?? { entradas: 0, saidas: 0 };
    if (l.tipo === "ENTRADA") atual.entradas += l.valorCentavos;
    else atual.saidas += l.valorCentavos;
    porDiaMap.set(chave, atual);
  }
  const fluxoUltimos30Dias = Array.from(porDiaMap.entries())
    .map(([data, valores]) => ({ data, ...valores }))
    .sort((a, b) => a.data.localeCompare(b.data));

  return {
    faturamentoMesCentavos: faturamentoMes._sum.valorCentavos ?? 0,
    despesasMesCentavos: despesasMes._sum.valorCentavos ?? 0,
    orcamentosPendentes: {
      quantidade: orcamentosPendentes._count,
      totalCentavos: orcamentosPendentes._sum.totalCentavos ?? 0,
    },
    aVencer7Dias: {
      receberQuantidade: contasReceberAVencer._count,
      receberCentavos: contasReceberAVencer._sum.valorCentavos ?? 0,
      pagarQuantidade: contasPagarAVencer._count,
      pagarCentavos: contasPagarAVencer._sum.valorCentavos ?? 0,
    },
    atrasadas: {
      receberQuantidade: contasReceberAtrasadas._count,
      receberCentavos: contasReceberAtrasadas._sum.valorCentavos ?? 0,
      pagarQuantidade: contasPagarAtrasadas._count,
      pagarCentavos: contasPagarAtrasadas._sum.valorCentavos ?? 0,
    },
    ordensEmAberto,
    ordensPorColuna: ordensPorColuna.map((c) => ({ nome: c.nome, quantidade: c._count.ordensProducao })),
    fluxoUltimos30Dias,
    ultimosOrcamentos: ultimosOrcamentos.map((o) => ({
      id: o.id,
      numero: o.numero,
      status: o.status,
      totalCentavos: o.totalCentavos,
      cliente: o.cliente.nome,
      criadoEm: o.criadoEm.toISOString(),
    })),
  };
}
