import { prisma } from "@/lib/prisma";

/**
 * Trilha de auditoria — registrada a partir da camada de rotas (não dos
 * services), logo após a ação já ter sido confirmada com sucesso. Falha ao
 * gravar o log nunca deve derrubar a resposta da rota — é sempre "melhor
 * esforço", nunca uma condição de sucesso da requisição.
 */
export async function registrarEvento(params: {
  empresaId: string;
  usuarioId: string | null;
  usuarioNome: string;
  acao: string;
  entidade: string;
  entidadeId?: string;
  descricao: string;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        empresaId: params.empresaId,
        usuarioId: params.usuarioId,
        usuarioNome: params.usuarioNome,
        acao: params.acao,
        entidade: params.entidade,
        entidadeId: params.entidadeId ?? null,
        descricao: params.descricao,
      },
    });
  } catch {
    // best-effort — não bloqueia a operação principal por falha no log
  }
}

export function listAuditLog(
  empresaId: string,
  options?: { limit?: number; entidade?: string; busca?: string },
) {
  return prisma.auditLog.findMany({
    where: {
      empresaId,
      ...(options?.entidade ? { entidade: options.entidade } : {}),
      ...(options?.busca
        ? {
            OR: [
              { descricao: { contains: options.busca, mode: "insensitive" } },
              { usuarioNome: { contains: options.busca, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: { criadoEm: "desc" },
    take: options?.limit ?? 200,
  });
}

export function listEntidadesAuditadas(empresaId: string) {
  return prisma.auditLog.findMany({
    where: { empresaId },
    select: { entidade: true },
    distinct: ["entidade"],
    orderBy: { entidade: "asc" },
  });
}
