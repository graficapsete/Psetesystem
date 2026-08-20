import { prisma } from "@/lib/prisma";
import type { EntregaInput } from "@/lib/validators/entrega.schema";
import type { StatusEntrega } from "@/generated/prisma/enums";

const INCLUDE_ORDEM = {
  ordemProducao: {
    select: {
      id: true,
      numero: true,
      orcamento: {
        select: {
          numero: true,
          cliente: { select: { nome: true } },
          logistica: true,
          enderecoEntrega: {
            select: { logradouro: true, numero: true, bairro: true, cidade: true, uf: true },
          },
        },
      },
    },
  },
} as const;

export function listEntregas(empresaId: string) {
  return prisma.entrega.findMany({
    where: { empresaId },
    include: INCLUDE_ORDEM,
    orderBy: { criadoEm: "desc" },
  });
}

export function listOrdensSemEntrega(empresaId: string) {
  return prisma.ordemProducao.findMany({
    where: { empresaId, entrega: null },
    select: {
      id: true,
      numero: true,
      orcamento: { select: { numero: true, cliente: { select: { nome: true } } } },
    },
    orderBy: { numero: "desc" },
  });
}

export async function criarEntrega(empresaId: string, data: EntregaInput) {
  const ordem = await prisma.ordemProducao.findFirst({ where: { id: data.ordemProducaoId, empresaId } });
  if (!ordem) throw new Error("Ordem de produção não encontrada");

  return prisma.entrega.create({
    data: {
      empresaId,
      ordemProducaoId: data.ordemProducaoId,
      responsavel: data.responsavel || null,
      endereco: data.endereco || null,
      dataPrevista: data.dataPrevista ? new Date(data.dataPrevista) : null,
      observacoes: data.observacoes || null,
    },
    include: INCLUDE_ORDEM,
  });
}

export async function atualizarStatusEntrega(empresaId: string, id: string, status: StatusEntrega) {
  const entrega = await prisma.entrega.findFirst({ where: { id, empresaId } });
  if (!entrega) throw new Error("Entrega não encontrada");

  const agora = new Date();
  return prisma.entrega.update({
    where: { id },
    data: {
      status,
      dataSaida: status === "SAIU_PARA_ENTREGA" && !entrega.dataSaida ? agora : entrega.dataSaida,
      dataEntrega: status === "ENTREGUE" && !entrega.dataEntrega ? agora : entrega.dataEntrega,
    },
    include: INCLUDE_ORDEM,
  });
}

export async function deletarEntrega(empresaId: string, id: string) {
  const entrega = await prisma.entrega.findFirst({ where: { id, empresaId } });
  if (!entrega) throw new Error("Entrega não encontrada");
  await prisma.entrega.delete({ where: { id } });
  return entrega;
}
