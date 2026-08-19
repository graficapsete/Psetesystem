import { prisma } from "@/lib/prisma";

export async function getQuadroPCP(empresaId: string) {
  const board = await prisma.kanbanBoard.findFirst({
    where: { empresaId, tipo: "PCP" },
    include: {
      colunas: { orderBy: { ordem: "asc" } },
      ordensProducao: {
        include: {
          orcamento: { include: { cliente: { select: { nome: true } } } },
          responsaveis: { include: { funcionario: { select: { id: true, nome: true } } } },
        },
        orderBy: { posicao: "asc" },
      },
    },
  });
  return board;
}

export async function moverOrdemProducao(
  empresaId: string,
  ordemId: string,
  colunaId: string,
  posicao: number,
) {
  const ordem = await prisma.ordemProducao.findFirst({ where: { id: ordemId, empresaId } });
  if (!ordem) throw new Error("Ordem de produção não encontrada");

  const coluna = await prisma.kanbanColuna.findFirst({
    where: { id: colunaId, board: { empresaId, tipo: "PCP" } },
  });
  if (!coluna) throw new Error("Coluna não encontrada");

  return prisma.ordemProducao.update({
    where: { id: ordemId },
    data: {
      colunaId,
      posicao,
      concluidoEm: coluna.nome.toLowerCase().includes("entregue") ? new Date() : ordem.concluidoEm,
    },
  });
}

export function getOrdemProducao(empresaId: string, id: string) {
  return prisma.ordemProducao.findFirst({
    where: { id, empresaId },
    include: {
      orcamento: {
        include: {
          cliente: { select: { nome: true, telefone: true } },
          itens: true,
        },
      },
      etapas: { orderBy: { ordem: "asc" } },
      responsaveis: { include: { funcionario: { select: { id: true, nome: true } } } },
    },
  });
}

export async function atribuirResponsavel(empresaId: string, ordemId: string, funcionarioId: string) {
  const ordem = await prisma.ordemProducao.findFirst({ where: { id: ordemId, empresaId } });
  if (!ordem) throw new Error("Ordem de produção não encontrada");

  return prisma.ordemProducaoResponsavel.upsert({
    where: { ordemProducaoId_funcionarioId: { ordemProducaoId: ordemId, funcionarioId } },
    create: { ordemProducaoId: ordemId, funcionarioId },
    update: {},
  });
}

export async function removerResponsavel(empresaId: string, ordemId: string, funcionarioId: string) {
  const ordem = await prisma.ordemProducao.findFirst({ where: { id: ordemId, empresaId } });
  if (!ordem) throw new Error("Ordem de produção não encontrada");

  return prisma.ordemProducaoResponsavel.delete({
    where: { ordemProducaoId_funcionarioId: { ordemProducaoId: ordemId, funcionarioId } },
  });
}
