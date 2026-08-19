import { prisma } from "@/lib/prisma";
import type { ClienteInput, ClienteContatoInput, ClienteEnderecoInput } from "@/lib/validators/cliente.schema";

export function listClientes(empresaId: string) {
  return prisma.cliente.findMany({
    where: { empresaId },
    include: { enderecos: true },
    orderBy: { nome: "asc" },
  });
}

export function getCliente(empresaId: string, id: string) {
  return prisma.cliente.findFirst({
    where: { id, empresaId },
    include: {
      contatos: { orderBy: { principal: "desc" } },
      enderecos: true,
    },
  });
}

export function createCliente(empresaId: string, data: ClienteInput) {
  return prisma.cliente.create({
    data: {
      empresaId,
      tipoPessoa: data.tipoPessoa,
      nome: data.nome,
      documento: data.documento,
      email: data.email || null,
      telefone: data.telefone || null,
      celular: data.celular || null,
      classificacao: data.classificacao ?? null,
      origem: data.origem || null,
      observacoes: data.observacoes || null,
    },
  });
}

export function updateCliente(empresaId: string, id: string, data: ClienteInput) {
  return prisma.cliente.update({
    where: { id, empresaId },
    data: {
      tipoPessoa: data.tipoPessoa,
      nome: data.nome,
      documento: data.documento,
      email: data.email || null,
      telefone: data.telefone || null,
      celular: data.celular || null,
      classificacao: data.classificacao ?? null,
      origem: data.origem || null,
      observacoes: data.observacoes || null,
    },
  });
}

export function setClienteAtivo(empresaId: string, id: string, ativo: boolean) {
  return prisma.cliente.update({ where: { id, empresaId }, data: { ativo } });
}

async function assertClienteDaEmpresa(empresaId: string, clienteId: string) {
  const cliente = await prisma.cliente.findFirst({ where: { id: clienteId, empresaId }, select: { id: true } });
  if (!cliente) throw new Error("Cliente não encontrado");
}

export async function addContato(empresaId: string, clienteId: string, data: ClienteContatoInput) {
  await assertClienteDaEmpresa(empresaId, clienteId);
  return prisma.clienteContato.create({
    data: {
      clienteId,
      nome: data.nome,
      cargo: data.cargo || null,
      telefone: data.telefone || null,
      email: data.email || null,
      principal: data.principal,
    },
  });
}

export async function removeContato(empresaId: string, clienteId: string, contatoId: string) {
  await assertClienteDaEmpresa(empresaId, clienteId);
  return prisma.clienteContato.delete({ where: { id: contatoId, clienteId } });
}

export async function addEndereco(empresaId: string, clienteId: string, data: ClienteEnderecoInput) {
  await assertClienteDaEmpresa(empresaId, clienteId);
  return prisma.clienteEndereco.create({
    data: {
      clienteId,
      tipo: data.tipo,
      logradouro: data.logradouro,
      numero: data.numero || null,
      complemento: data.complemento || null,
      bairro: data.bairro || null,
      cidade: data.cidade,
      uf: data.uf.toUpperCase(),
      cep: data.cep || null,
    },
  });
}

export async function removeEndereco(empresaId: string, clienteId: string, enderecoId: string) {
  await assertClienteDaEmpresa(empresaId, clienteId);
  return prisma.clienteEndereco.delete({ where: { id: enderecoId, clienteId } });
}
