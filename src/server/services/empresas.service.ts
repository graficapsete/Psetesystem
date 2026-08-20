import { prisma } from "@/lib/prisma";
import type { EmpresaInput } from "@/lib/validators/empresa.schema";

const COLUNAS_PCP_PADRAO = ["A Produzir", "Em Produção", "Acabamento", "Pronto", "Entregue"];
const COLUNAS_CRM_PADRAO = ["Novo Lead", "Contato Feito", "Proposta Enviada", "Fechado"];

export function listEmpresasDoUsuario(usuarioId: string) {
  return prisma.empresa.findMany({
    where: { usuarios: { some: { usuarioId } } },
    orderBy: { nomeFantasia: "asc" },
  });
}

/**
 * Cria a empresa e já provisiona: o vínculo ADMIN do usuário criador, a
 * configuração de precificação padrão e os quadros Kanban (PCP e CRM) com
 * colunas padrão — para que PCP e CRM (Fases 5 e 8) já tenham onde operar.
 */
export async function createEmpresa(data: EmpresaInput, criadoPorUsuarioId: string) {
  return prisma.$transaction(async (tx) => {
    const empresa = await tx.empresa.create({
      data: {
        razaoSocial: data.razaoSocial,
        nomeFantasia: data.nomeFantasia,
        cnpj: data.cnpj,
        email: data.email || null,
        telefone: data.telefone || null,
        endereco: data.endereco || null,
        regimeTributario: data.regimeTributario || null,
        inscricaoEstadual: data.inscricaoEstadual || null,
        inscricaoMunicipal: data.inscricaoMunicipal || null,
      },
    });

    await tx.usuarioEmpresa.create({
      data: { usuarioId: criadoPorUsuarioId, empresaId: empresa.id, papel: "ADMIN" },
    });

    await tx.configuracaoPrecificacao.create({
      data: { empresaId: empresa.id },
    });

    await tx.kanbanBoard.create({
      data: {
        empresaId: empresa.id,
        tipo: "PCP",
        nome: "Produção",
        colunas: {
          create: COLUNAS_PCP_PADRAO.map((nome, ordem) => ({ nome, ordem })),
        },
      },
    });

    await tx.kanbanBoard.create({
      data: {
        empresaId: empresa.id,
        tipo: "CRM",
        nome: "Pipeline de Vendas",
        colunas: {
          create: COLUNAS_CRM_PADRAO.map((nome, ordem) => ({ nome, ordem })),
        },
      },
    });

    return empresa;
  });
}

export function updateEmpresa(id: string, data: EmpresaInput) {
  return prisma.empresa.update({
    where: { id },
    data: {
      razaoSocial: data.razaoSocial,
      nomeFantasia: data.nomeFantasia,
      cnpj: data.cnpj,
      email: data.email || null,
      telefone: data.telefone || null,
      endereco: data.endereco || null,
      regimeTributario: data.regimeTributario || null,
      inscricaoEstadual: data.inscricaoEstadual || null,
      inscricaoMunicipal: data.inscricaoMunicipal || null,
    },
  });
}

export function setEmpresaAtiva(id: string, ativo: boolean) {
  return prisma.empresa.update({ where: { id }, data: { ativo } });
}
