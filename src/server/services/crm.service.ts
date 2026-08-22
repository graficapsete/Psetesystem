import { prisma } from "@/lib/prisma";
import type { LeadInput, LeadUpdateInput, AtividadeInput, OportunidadeUpdateInput } from "@/lib/validators/crm.schema";

export function listLeads(empresaId: string) {
  return prisma.lead.findMany({
    where: { empresaId },
    include: { oportunidades: { select: { id: true } } },
    orderBy: { criadoEm: "desc" },
  });
}

export async function updateLead(empresaId: string, id: string, data: LeadUpdateInput) {
  const lead = await prisma.lead.findFirst({ where: { id, empresaId } });
  if (!lead) throw new Error("Lead não encontrado");

  return prisma.lead.update({
    where: { id },
    data: {
      nome: data.nome,
      telefone: data.telefone || null,
      email: data.email || null,
      origem: data.origem,
    },
  });
}

export async function deleteLead(empresaId: string, id: string) {
  const lead = await prisma.lead.findFirst({
    where: { id, empresaId },
    include: { _count: { select: { oportunidades: true } } },
  });
  if (!lead) throw new Error("Lead não encontrado");
  if (lead._count.oportunidades > 0) {
    throw new Error("Este lead tem oportunidades no pipeline — remova-as antes de excluir o lead");
  }

  return prisma.lead.delete({ where: { id } });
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

export async function updateOportunidade(empresaId: string, id: string, data: OportunidadeUpdateInput) {
  const oportunidade = await prisma.oportunidade.findFirst({ where: { id, empresaId } });
  if (!oportunidade) throw new Error("Oportunidade não encontrada");

  return prisma.oportunidade.update({
    where: { id },
    data: {
      titulo: data.titulo,
      valorEstimadoCentavos: data.valorEstimadoCentavos ?? null,
      vendedorId: data.vendedorId || null,
    },
  });
}

export async function marcarOportunidadePerdida(empresaId: string, id: string, motivoPerda: string) {
  const oportunidade = await prisma.oportunidade.findFirst({ where: { id, empresaId } });
  if (!oportunidade) throw new Error("Oportunidade não encontrada");

  return prisma.oportunidade.update({
    where: { id },
    data: { perdido: true, motivoPerda, fechadoEm: oportunidade.fechadoEm ?? new Date() },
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

export async function deleteAtividade(empresaId: string, atividadeId: string) {
  const atividade = await prisma.atividade.findFirst({
    where: { id: atividadeId, oportunidade: { empresaId } },
  });
  if (!atividade) throw new Error("Atividade não encontrada");

  return prisma.atividade.delete({ where: { id: atividadeId } });
}

// ============ CONTEXTO POR CLIENTE/LEAD (painel lateral de Conversas) ============

/** Oportunidade não tem clienteId direto (só leadId) — filtra pelo relacionamento com o Lead. */
export function listOportunidadesPorCliente(empresaId: string, clienteId: string) {
  return prisma.oportunidade.findMany({
    where: { empresaId, perdido: false, lead: { clienteId } },
    select: { id: true, titulo: true, valorEstimadoCentavos: true, coluna: { select: { nome: true } } },
    orderBy: { criadoEm: "desc" },
  });
}

export function listOportunidadesPorLead(empresaId: string, leadId: string) {
  return prisma.oportunidade.findMany({
    where: { empresaId, perdido: false, leadId },
    select: { id: true, titulo: true, valorEstimadoCentavos: true, coluna: { select: { nome: true } } },
    orderBy: { criadoEm: "desc" },
  });
}
