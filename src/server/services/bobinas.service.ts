import { prisma } from "@/lib/prisma";

export function listMateriaisComBobina(empresaId: string) {
  return prisma.insumo.findMany({
    where: { empresaId, ativo: true, larguraBobinaMetros: { not: null } },
    select: { id: true, nome: true, unidadeMedida: true, larguraBobinaMetros: true },
    orderBy: { nome: "asc" },
  });
}

export async function listOrdensPorMaterial(empresaId: string, insumoId: string) {
  const insumo = await prisma.insumo.findFirst({ where: { id: insumoId, empresaId } });
  if (!insumo) throw new Error("Material não encontrado");
  if (!insumo.larguraBobinaMetros) throw new Error("Este material não tem largura de bobina configurada");

  const ordens = await prisma.ordemProducao.findMany({
    where: {
      empresaId,
      concluidoEm: null,
      orcamento: {
        itens: {
          some: { produtoTemplate: { composicaoInsumos: { some: { insumoId } } } },
        },
      },
    },
    include: {
      orcamento: {
        include: {
          cliente: { select: { nome: true } },
          itens: {
            where: { produtoTemplate: { composicaoInsumos: { some: { insumoId } } } },
            include: { produtoTemplate: { select: { nome: true } } },
          },
        },
      },
      arquivos: { select: { id: true } },
    },
    orderBy: { numero: "asc" },
  });

  return { insumo, ordens };
}
