import { prisma } from "@/lib/prisma";
import { calcularCustoHoraMaquina } from "@/lib/pricing/engine";
import type {
  InsumoInput,
  MaquinaInput,
  CustoFixoInput,
  ServicoInput,
  ProdutoTemplateInput,
  ComposicaoInsumoInput,
  ComposicaoServicoInput,
  ConfiguracaoPrecificacaoInput,
} from "@/lib/validators/precificacao.schema";

// ============ INSUMOS ============

export function listInsumos(empresaId: string) {
  return prisma.insumo.findMany({ where: { empresaId }, orderBy: { nome: "asc" } });
}

export function createInsumo(empresaId: string, data: InsumoInput) {
  return prisma.insumo.create({
    data: {
      empresaId,
      nome: data.nome,
      unidadeMedida: data.unidadeMedida,
      custoUnitarioCentavos: data.custoUnitarioCentavos,
      percentualPerda: data.percentualPerda,
      estoqueAtual: data.estoqueAtual ?? null,
      estoqueMinimo: data.estoqueMinimo ?? null,
      larguraBobinaMetros: data.larguraBobinaMetros ?? null,
    },
  });
}

export function updateInsumo(empresaId: string, id: string, data: InsumoInput) {
  return prisma.insumo.update({
    where: { id, empresaId },
    data: {
      nome: data.nome,
      unidadeMedida: data.unidadeMedida,
      custoUnitarioCentavos: data.custoUnitarioCentavos,
      percentualPerda: data.percentualPerda,
      estoqueAtual: data.estoqueAtual ?? null,
      estoqueMinimo: data.estoqueMinimo ?? null,
      larguraBobinaMetros: data.larguraBobinaMetros ?? null,
    },
  });
}

export function setInsumoAtivo(empresaId: string, id: string, ativo: boolean) {
  return prisma.insumo.update({ where: { id, empresaId }, data: { ativo } });
}

// ============ MÁQUINAS ============

export function listMaquinas(empresaId: string) {
  return prisma.maquina.findMany({ where: { empresaId }, orderBy: { nome: "asc" } });
}

export function createMaquina(empresaId: string, data: MaquinaInput) {
  const custoHoraCalculadoCentavos = calcularCustoHoraMaquina({
    valorAquisicaoCentavos: data.valorAquisicaoCentavos ?? null,
    vidaUtilMeses: data.vidaUtilMeses ?? null,
    custoManutencaoMensalCentavos: data.custoManutencaoMensalCentavos,
    horasProdutivasMes: data.horasProdutivasMes,
  });
  return prisma.maquina.create({
    data: {
      empresaId,
      nome: data.nome,
      valorAquisicaoCentavos: data.valorAquisicaoCentavos ?? null,
      vidaUtilMeses: data.vidaUtilMeses ?? null,
      custoManutencaoMensalCentavos: data.custoManutencaoMensalCentavos,
      horasProdutivasMes: data.horasProdutivasMes,
      custoHoraCalculadoCentavos,
    },
  });
}

export function updateMaquina(empresaId: string, id: string, data: MaquinaInput) {
  const custoHoraCalculadoCentavos = calcularCustoHoraMaquina({
    valorAquisicaoCentavos: data.valorAquisicaoCentavos ?? null,
    vidaUtilMeses: data.vidaUtilMeses ?? null,
    custoManutencaoMensalCentavos: data.custoManutencaoMensalCentavos,
    horasProdutivasMes: data.horasProdutivasMes,
  });
  return prisma.maquina.update({
    where: { id, empresaId },
    data: {
      nome: data.nome,
      valorAquisicaoCentavos: data.valorAquisicaoCentavos ?? null,
      vidaUtilMeses: data.vidaUtilMeses ?? null,
      custoManutencaoMensalCentavos: data.custoManutencaoMensalCentavos,
      horasProdutivasMes: data.horasProdutivasMes,
      custoHoraCalculadoCentavos,
    },
  });
}

export function setMaquinaAtiva(empresaId: string, id: string, ativo: boolean) {
  return prisma.maquina.update({ where: { id, empresaId }, data: { ativo } });
}

// ============ CUSTOS FIXOS ============

export function listCustosFixos(empresaId: string) {
  return prisma.custoFixo.findMany({ where: { empresaId }, orderBy: { descricao: "asc" } });
}

export function createCustoFixo(empresaId: string, data: CustoFixoInput) {
  return prisma.custoFixo.create({
    data: {
      empresaId,
      descricao: data.descricao,
      categoria: data.categoria,
      valorMensalCentavos: data.valorMensalCentavos,
    },
  });
}

export function updateCustoFixo(empresaId: string, id: string, data: CustoFixoInput) {
  return prisma.custoFixo.update({
    where: { id, empresaId },
    data: {
      descricao: data.descricao,
      categoria: data.categoria,
      valorMensalCentavos: data.valorMensalCentavos,
    },
  });
}

export function setCustoFixoAtivo(empresaId: string, id: string, ativo: boolean) {
  return prisma.custoFixo.update({ where: { id, empresaId }, data: { ativo } });
}

// ============ SERVIÇOS DE PRODUÇÃO ============

export function listServicos(empresaId: string) {
  return prisma.servicoProducao.findMany({
    where: { empresaId },
    include: { maquina: { select: { id: true, nome: true } } },
    orderBy: { nome: "asc" },
  });
}

export function createServico(empresaId: string, data: ServicoInput) {
  return prisma.servicoProducao.create({
    data: {
      empresaId,
      nome: data.nome,
      maquinaId: data.maquinaId || null,
      tempoPadraoMinutos: data.tempoPadraoMinutos,
      unidadeReferencia: data.unidadeReferencia,
      custoMaoDeObraHoraCentavos: data.custoMaoDeObraHoraCentavos,
    },
  });
}

export function updateServico(empresaId: string, id: string, data: ServicoInput) {
  return prisma.servicoProducao.update({
    where: { id, empresaId },
    data: {
      nome: data.nome,
      maquinaId: data.maquinaId || null,
      tempoPadraoMinutos: data.tempoPadraoMinutos,
      unidadeReferencia: data.unidadeReferencia,
      custoMaoDeObraHoraCentavos: data.custoMaoDeObraHoraCentavos,
    },
  });
}

export function setServicoAtivo(empresaId: string, id: string, ativo: boolean) {
  return prisma.servicoProducao.update({ where: { id, empresaId }, data: { ativo } });
}

// ============ TEMPLATES DE PRODUTO ============

export function listProdutoTemplates(empresaId: string) {
  return prisma.produtoTemplate.findMany({ where: { empresaId }, orderBy: { nome: "asc" } });
}

export function getProdutoTemplate(empresaId: string, id: string) {
  return prisma.produtoTemplate.findFirst({
    where: { id, empresaId },
    include: {
      composicaoInsumos: { include: { insumo: true } },
      composicaoServicos: { include: { servico: { include: { maquina: true } } } },
    },
  });
}

export function listProdutoTemplatesComComposicao(empresaId: string) {
  return prisma.produtoTemplate.findMany({
    where: { empresaId, ativo: true },
    include: {
      composicaoInsumos: { include: { insumo: true } },
      composicaoServicos: { include: { servico: { include: { maquina: true } } } },
    },
    orderBy: { nome: "asc" },
  });
}

export function createProdutoTemplate(empresaId: string, data: ProdutoTemplateInput) {
  return prisma.produtoTemplate.create({
    data: {
      empresaId,
      nome: data.nome,
      categoria: data.categoria || null,
      unidadeBase: data.unidadeBase,
      descricao: data.descricao || null,
    },
  });
}

export function updateProdutoTemplate(empresaId: string, id: string, data: ProdutoTemplateInput) {
  return prisma.produtoTemplate.update({
    where: { id, empresaId },
    data: {
      nome: data.nome,
      categoria: data.categoria || null,
      unidadeBase: data.unidadeBase,
      descricao: data.descricao || null,
    },
  });
}

export function setProdutoTemplateAtivo(empresaId: string, id: string, ativo: boolean) {
  return prisma.produtoTemplate.update({ where: { id, empresaId }, data: { ativo } });
}

async function assertTemplateDaEmpresa(empresaId: string, templateId: string) {
  const template = await prisma.produtoTemplate.findFirst({
    where: { id: templateId, empresaId },
    select: { id: true },
  });
  if (!template) throw new Error("Template não encontrado");
}

export async function addComposicaoInsumo(empresaId: string, templateId: string, data: ComposicaoInsumoInput) {
  await assertTemplateDaEmpresa(empresaId, templateId);
  return prisma.composicaoInsumo.create({
    data: {
      produtoTemplateId: templateId,
      insumoId: data.insumoId,
      quantidadePorUnidadeBase: data.quantidadePorUnidadeBase,
    },
  });
}

export async function removeComposicaoInsumo(empresaId: string, templateId: string, composicaoId: string) {
  await assertTemplateDaEmpresa(empresaId, templateId);
  return prisma.composicaoInsumo.delete({ where: { id: composicaoId, produtoTemplateId: templateId } });
}

export async function addComposicaoServico(empresaId: string, templateId: string, data: ComposicaoServicoInput) {
  await assertTemplateDaEmpresa(empresaId, templateId);
  return prisma.composicaoServico.create({
    data: {
      produtoTemplateId: templateId,
      servicoId: data.servicoId,
      quantidadePorUnidadeBase: data.quantidadePorUnidadeBase,
    },
  });
}

export async function removeComposicaoServico(empresaId: string, templateId: string, composicaoId: string) {
  await assertTemplateDaEmpresa(empresaId, templateId);
  return prisma.composicaoServico.delete({ where: { id: composicaoId, produtoTemplateId: templateId } });
}

// ============ CONFIGURAÇÃO DE PRECIFICAÇÃO ============

export async function getConfiguracaoPrecificacao(empresaId: string) {
  const existente = await prisma.configuracaoPrecificacao.findUnique({ where: { empresaId } });
  if (existente) return existente;
  return prisma.configuracaoPrecificacao.create({ data: { empresaId } });
}

export function updateConfiguracaoPrecificacao(empresaId: string, data: ConfiguracaoPrecificacaoInput) {
  return prisma.configuracaoPrecificacao.upsert({
    where: { empresaId },
    create: { empresaId, ...data },
    update: data,
  });
}

/** Soma dos custos fixos mensais ativos da empresa — usado para calcular quanto um orçamento contribui para pagá-los. */
export async function getCustoFixoMensalTotal(empresaId: string): Promise<number> {
  const resultado = await prisma.custoFixo.aggregate({
    where: { empresaId, ativo: true },
    _sum: { valorMensalCentavos: true },
  });
  return resultado._sum.valorMensalCentavos ?? 0;
}
