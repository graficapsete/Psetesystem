import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth/password";
import type { FuncionarioInput } from "@/lib/validators/funcionario.schema";
import type { PapelUsuario } from "@/generated/prisma/enums";

export function listFuncionarios(empresaId: string) {
  return prisma.funcionario.findMany({
    where: { empresaId },
    include: { usuario: { select: { email: true } } },
    orderBy: { nome: "asc" },
  });
}

export function listFuncionariosAtivos(empresaId: string) {
  return prisma.funcionario.findMany({
    where: { empresaId, ativo: true },
    select: { id: true, nome: true, percentualComissao: true },
    orderBy: { nome: "asc" },
  });
}

/** Lista mínima (sem dados sensíveis de comissão) para atribuição em ordens de produção. */
export function listFuncionariosParaAtribuicao(empresaId: string) {
  return prisma.funcionario.findMany({
    where: { empresaId, ativo: true },
    select: { id: true, nome: true },
    orderBy: { nome: "asc" },
  });
}

export async function createFuncionario(empresaId: string, data: FuncionarioInput) {
  return prisma.$transaction(async (tx) => {
    let usuarioId: string | undefined;

    if (data.criarAcesso) {
      const existente = await tx.usuario.findUnique({ where: { email: data.email! } });
      if (existente) {
        throw new Error("Já existe um usuário com este e-mail");
      }
      const usuario = await tx.usuario.create({
        data: {
          nome: data.nome,
          email: data.email!,
          senhaHash: await hashPassword(data.senha!),
        },
      });
      await tx.usuarioEmpresa.create({
        data: { usuarioId: usuario.id, empresaId, papel: data.papel as PapelUsuario },
      });
      usuarioId = usuario.id;
    }

    return tx.funcionario.create({
      data: {
        empresaId,
        usuarioId,
        nome: data.nome,
        cargo: data.cargo || null,
        telefone: data.telefone || null,
        email: data.email || null,
        percentualComissao: data.percentualComissao ?? null,
      },
    });
  });
}

/**
 * Desativar/reativar o funcionário também desativa/reativa o login (Usuario.ativo)
 * quando ele tiver acesso ao sistema — antes só o Funcionario.ativo era tocado,
 * e o login (auth/login/route.ts) checa Usuario.ativo, não Funcionario.ativo, o
 * que deixava um funcionário "desativado" continuar entrando normalmente.
 */
export async function setFuncionarioAtivo(empresaId: string, id: string, ativo: boolean) {
  const funcionario = await prisma.funcionario.findFirst({ where: { id, empresaId } });
  if (!funcionario) throw new Error("Funcionário não encontrado");

  if (funcionario.usuarioId) {
    await prisma.usuario.update({ where: { id: funcionario.usuarioId }, data: { ativo } });
  }

  return prisma.funcionario.update({
    where: { id, empresaId },
    data: { ativo },
  });
}

export async function resetarSenhaFuncionario(empresaId: string, funcionarioId: string, novaSenha: string) {
  const funcionario = await prisma.funcionario.findFirst({ where: { id: funcionarioId, empresaId } });
  if (!funcionario) throw new Error("Funcionário não encontrado");
  if (!funcionario.usuarioId) throw new Error("Este funcionário não tem acesso ao sistema");

  await prisma.usuario.update({
    where: { id: funcionario.usuarioId },
    data: { senhaHash: await hashPassword(novaSenha) },
  });
}
