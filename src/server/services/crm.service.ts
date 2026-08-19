import { prisma } from "@/lib/prisma";
import type { LeadInput, AtividadeInput } from "@/lib/validators/crm.schema";

export function listLeads(empresaId: string) {
  return prisma.lead.findMany({
    where: { empresaId },
    include: { oportunidades: { select: { id: true } } },
    orderBy: { criadoEm: "desc" },
  });
}

export async function createLead(empresaId: string, data: LeadInput) {
  return prisma.$transaction(async (tx) => {
    const lead = await tx.lead.create({
      data: {
        empresaId,
        nome: data.nome,
        telefone: data.telefone || null,
        email: data.email || null,
        origem: data.origem,
      },
    });

    if (data.criarOportunidade) {
      await criarOportunidadeParaLead(tx, empresaId, lead.id, data.titulo || data.nome, data.valorEstimadoCentavos);
    }

    return lead;
  });
}

async function criarOportunidadeParaLead(
  tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
  empresaId: string,
  leadId: string,
  titulo: string,
  valorEstimadoCentavos?: number,
) {
  const board = await tx.kanbanBoard.findFirst({
    where: { empresaId, tipo: "CRM" },
    include: { colunas: { orderBy: { ordem: "asc" }, take: 1 } },
  });
  if (!board || board.colunas.length === 0) {
    throw new Error("Quadro de CRM não encontrado para esta empresa");
  }

  const ultima = await tx.oportunidade.findMany({
    where: { empresaId, colunaId: board.colunas[0].id },
    orderBy: { posicao: "desc" },
    take: 1,
  });
  const posicao = (ultima[0]?.posicao ?? -1) + 1;

  return tx.oportunidade.create({
    data: {
      empresaId,
      leadId,
      boardId: board.id,
      colunaId: board.colunas[0].id,
      titulo,
      valorEstimadoCentavos: valorEstimadoCentavos ?? null,
      posicao,
    },
  });
}

export async function getPipelineCRM(empresaId: string) {
  const board = await prisma.kanbanBoard.findFirst({
    where: { empresaId, tipo: "CRM" },
    include: {
      colunas: { orderBy: { ordem: "asc" } },
      oportunidades: {
        where: { perdido: false },
        include: {
          lead: { select: { nome: true, telefone: true } },
          vendedor: { select: { nome: true } },
        },
        orderBy: { posicao: "asc" },
      },
    },
  });
  return board;
}

export async function moverOportunidade(empresaId: string, id: string, colunaId: string, posicao: number) {
  const oportunidade = await prisma.oportunidade.findFirst({ where: { id, empresaId } });
  if (!oportunidade) throw new Error("Oportunidade não encontrada");

  const coluna = await prisma.kanbanColuna.findFirst({
    where: { id: colunaId, board: { empresaId, tipo: "CRM" } },
  });
  if (!coluna) throw new Error("Coluna não encontrada");

  return prisma.oportunidade.update({
    where: { id },
    data: {
      colunaId,
      posicao,
      fechadoEm: coluna.nome.toLowerCase().includes("fechado") ? new Date() : oportunidade.fechadoEm,
    },
  });
}

export function getOportunidade(empresaId: string, id: string) {
  return prisma.oportunidade.findFirst({
    where: { id, empresaId },
    include: {
      lead: true,
      vendedor: { select: { id: true, nome: true } },
      atividades: { orderBy: { criadoEm: "desc" } },
    },
  });
}

export async function addAtividade(empresaId: string, oportunidadeId: string, data: AtividadeInput) {
  const oportunidade = await prisma.oportunidade.findFirst({ where: { id: oportunidadeId, empresaId } });
  if (!oportunidade) throw new Error("Oportunidade não encontrada");

  return prisma.atividade.create({
    data: {
      oportunidadeId,
      tipo: data.tipo,
      descricao: data.descricao,
      dataPrevista: data.dataPrevista ? new Date(data.dataPrevista) : null,
    },
  });
}

export async function toggleAtividadeConcluida(empresaId: string, atividadeId: string, concluida: boolean) {
  const atividade = await prisma.atividade.findFirst({
    where: { id: atividadeId, oportunidade: { empresaId } },
  });
  if (!atividade) throw new Error("Atividade não encontrada");

  return prisma.atividade.update({ where: { id: atividadeId }, data: { concluida } });
}
