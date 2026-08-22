import { prisma } from "@/lib/prisma";
import type { CompraInput, AjusteEstoqueInput, ConsumoProducaoInput } from "@/lib/validators/compras.schema";

export function listCompras(empresaId: string) {
  return prisma.compra.findMany({
    where: { empresaId },
    include: { fornecedor: { select: { nome: true } }, itens: { select: { id: true } } },
    orderBy: { criadoEm: "desc" },
  });
}

async function proximoNumeroCompra(empresaId: string): Promise<number> {
  const ultima = await prisma.compra.findFirst({
    where: { empresaId },
    orderBy: { numero: "desc" },
    select: { numero: true },
  });
  return (ultima?.numero ?? 0) + 1;
}

export async function createCompra(empresaId: string, data: CompraInput) {
  const itensComTotal = data.itens.map((item) => ({
    insumoId: item.insumoId,
    quantidade: item.quantidade,
    valorUnitarioCentavos: item.valorUnitarioCentavos,
    valorTotalCentavos: Math.round(item.quantidade * item.valorUnitarioCentavos),
  }));
  const valorTotalCentavos = itensComTotal.reduce((soma, i) => soma + i.valorTotalCentavos, 0);
  const numero = await proximoNumeroCompra(empresaId);

  return prisma.compra.create({
    data: {
      empresaId,
      fornecedorId: data.fornecedorId,
      numero,
      observacoes: data.observacoes || null,
      valorTotalCentavos,
      itens: { create: itensComTotal },
    },
    include: { itens: true },
  });
}

/**
 * Marca a compra como recebida: dá entrada no estoque de cada material
 * (registrando a movimentação) e gera a conta a pagar correspondente ao
 * fornecedor.
 */
export async function receberCompra(empresaId: string, compraId: string) {
  return prisma.$transaction(async (tx) => {
    const compra = await tx.compra.findFirst({
      where: { id: compraId, empresaId },
      include: { itens: true, fornecedor: { select: { nome: true } } },
    });
    if (!compra) throw new Error("Compra não encontrada");
    if (compra.status !== "PENDENTE") throw new Error("Esta compra já foi recebida ou cancelada");

    for (const item of compra.itens) {
      const insumo = await tx.insumo.findUnique({
        where: { id: item.insumoId },
        select: { estoqueAtual: true, custoUnitarioCentavos: true },
      });
      const custoMudou = insumo != null && item.valorUnitarioCentavos !== insumo.custoUnitarioCentavos;

      await tx.insumo.update({
        where: { id: item.insumoId },
        data: {
          estoqueAtual: (insumo?.estoqueAtual ?? 0) + item.quantidade,
          ...(custoMudou ? { custoUnitarioCentavos: item.valorUnitarioCentavos } : {}),
        },
      });
      if (custoMudou) {
        await tx.insumoHistoricoCusto.create({
          data: {
            empresaId,
            insumoId: item.insumoId,
            custoUnitarioAnteriorCentavos: insumo.custoUnitarioCentavos,
            custoUnitarioNovoCentavos: item.valorUnitarioCentavos,
            origem: "COMPRA",
            compraId: compra.id,
          },
        });
      }
      await tx.estoqueMovimentacao.create({
        data: {
          empresaId,
          insumoId: item.insumoId,
          tipo: "ENTRADA",
          quantidade: item.quantidade,
          motivo: "COMPRA",
          referenciaId: compra.id,
        },
      });
    }

    const dataVencimento = new Date();
    dataVencimento.setDate(dataVencimento.getDate() + 30);
    await tx.contaPagar.create({
      data: {
        empresaId,
        fornecedorId: compra.fornecedorId,
        descricao: `Compra #${compra.numero} - ${compra.fornecedor.nome}`,
        categoria: "Insumos",
        valorCentavos: compra.valorTotalCentavos,
        dataVencimento,
      },
    });

    return tx.compra.update({
      where: { id: compraId },
      data: { status: "RECEBIDA", recebidaEm: new Date() },
    });
  });
}

export async function ajustarEstoque(empresaId: string, insumoId: string, data: AjusteEstoqueInput) {
  return prisma.$transaction(async (tx) => {
    const insumo = await tx.insumo.findFirst({ where: { id: insumoId, empresaId } });
    if (!insumo) throw new Error("Material não encontrado");

    const delta = data.tipo === "ENTRADA" ? data.quantidade : -data.quantidade;
    const novoEstoque = (insumo.estoqueAtual ?? 0) + delta;

    await tx.estoqueMovimentacao.create({
      data: {
        empresaId,
        insumoId,
        tipo: data.tipo,
        quantidade: data.quantidade,
        motivo: "AJUSTE",
        observacoes: data.observacoes || null,
      },
    });

    return tx.insumo.update({ where: { id: insumoId }, data: { estoqueAtual: novoEstoque } });
  });
}

export function listMovimentacoesEstoque(empresaId: string, insumoId: string) {
  return prisma.estoqueMovimentacao.findMany({
    where: { empresaId, insumoId },
    orderBy: { criadoEm: "desc" },
    take: 50,
  });
}

/**
 * Registra o consumo real de material de uma Ordem de Produção — baixa o
 * estoque do insumo e grava a movimentação com motivo CONSUMO_PRODUCAO,
 * referenciando a OP pelo referenciaId genérico (sem relação direta no
 * schema). É o dado que fecha a margem realizada de verdade, em vez de só
 * repetir a margem cotada.
 */
export async function registrarConsumoProducao(
  empresaId: string,
  ordemProducaoId: string,
  data: ConsumoProducaoInput,
) {
  return prisma.$transaction(async (tx) => {
    const ordem = await tx.ordemProducao.findFirst({ where: { id: ordemProducaoId, empresaId } });
    if (!ordem) throw new Error("Ordem de produção não encontrada");

    const insumo = await tx.insumo.findFirst({ where: { id: data.insumoId, empresaId } });
    if (!insumo) throw new Error("Material não encontrado");

    await tx.estoqueMovimentacao.create({
      data: {
        empresaId,
        insumoId: data.insumoId,
        tipo: "SAIDA",
        quantidade: data.quantidade,
        motivo: "CONSUMO_PRODUCAO",
        referenciaId: ordemProducaoId,
      },
    });

    return tx.insumo.update({
      where: { id: data.insumoId },
      data: { estoqueAtual: (insumo.estoqueAtual ?? 0) - data.quantidade },
    });
  });
}

export function getConsumoProducao(empresaId: string, ordemProducaoId: string) {
  return prisma.estoqueMovimentacao.findMany({
    where: { empresaId, motivo: "CONSUMO_PRODUCAO", referenciaId: ordemProducaoId },
    include: { insumo: { select: { nome: true, unidadeMedida: true, custoUnitarioCentavos: true } } },
    orderBy: { criadoEm: "desc" },
  });
}
