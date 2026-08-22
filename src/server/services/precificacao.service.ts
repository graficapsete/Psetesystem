import { prisma } from "@/lib/prisma";
import { calcularCustoHoraMaquina } from "@/lib/pricing/engine";
import { BIBLIOTECA_MATERIAIS, BIBLIOTECA_MAQUINAS, BIBLIOTECA_SERVICOS, BIBLIOTECA_TEMPLATES } from "@/lib/biblioteca-catalogo";
import type {
  InsumoInput,
  MaquinaInput,
  CustoFixoInput,
  ServicoInput,
  ProdutoTemplateInput,
  ComposicaoInsumoInput,
  ComposicaoServicoInput,
  FaixaPrecoTemplateInput,
  ConfiguracaoPrecificacaoInput,
} from "@/lib/validators/precificacao.schema";
import { chamarOpenAIEstruturado, paraOpenAIConfig } from "@/server/services/openai.service";
import { sugestaoInsumoResponseSchema, type SugestaoInsumo } from "@/lib/validators/ia.schema";

// ============ INSUMOS ============

export function listInsumos(empresaId: string) {
  return prisma.insumo.findMany({
    where: { empresaId },
    include: { historicoCustos: { orderBy: { criadoEm: "desc" }, take: 1, select: { criadoEm: true } } },
    orderBy: { nome: "asc" },
  });
}

export function listHistoricoCustoInsumo(empresaId: string, insumoId: string, take = 10) {
  return prisma.insumoHistoricoCusto.findMany({
    where: { empresaId, insumoId },
    orderBy: { criadoEm: "desc" },
    take,
  });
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
  return prisma.$transaction(async (tx) => {
    const atual = await tx.insumo.findFirst({ where: { id, empresaId }, select: { custoUnitarioCentavos: true } });
    if (!atual) throw new Error("Material não encontrado");

    const insumo = await tx.insumo.update({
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

    if (data.custoUnitarioCentavos !== atual.custoUnitarioCentavos) {
      await tx.insumoHistoricoCusto.create({
        data: {
          empresaId,
          insumoId: id,
          custoUnitarioAnteriorCentavos: atual.custoUnitarioCentavos,
          custoUnitarioNovoCentavos: data.custoUnitarioCentavos,
          origem: "MANUAL",
        },
      });
    }
    return insumo;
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
      custoTintaPorM2Centavos: data.custoTintaPorM2Centavos ?? null,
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
      custoTintaPorM2Centavos: data.custoTintaPorM2Centavos ?? null,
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
      faixasPreco: { orderBy: { quantidadeMinima: "asc" } },
    },
  });
}

export function listProdutoTemplatesComComposicao(empresaId: string) {
  return prisma.produtoTemplate.findMany({
    where: { empresaId, ativo: true },
    include: {
      composicaoInsumos: { include: { insumo: true } },
      composicaoServicos: { include: { servico: { include: { maquina: true } } } },
      faixasPreco: { orderBy: { quantidadeMinima: "asc" } },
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
      precoVendaManualCentavos: data.precoVendaManualCentavos ?? null,
      precoMercadoReferenciaCentavos: data.precoMercadoReferenciaCentavos ?? null,
      precoMercadoAtualizadoEm: data.precoMercadoReferenciaCentavos != null ? new Date() : null,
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
      precoVendaManualCentavos: data.precoVendaManualCentavos ?? null,
      precoMercadoReferenciaCentavos: data.precoMercadoReferenciaCentavos ?? null,
      precoMercadoAtualizadoEm: data.precoMercadoReferenciaCentavos != null ? new Date() : null,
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

export async function addFaixaPreco(empresaId: string, templateId: string, data: FaixaPrecoTemplateInput) {
  await assertTemplateDaEmpresa(empresaId, templateId);
  return prisma.faixaPrecoTemplate.create({
    data: {
      produtoTemplateId: templateId,
      quantidadeMinima: data.quantidadeMinima,
      quantidadeMaxima: data.quantidadeMaxima ?? null,
      precoVendaCentavos: data.precoVendaCentavos,
    },
  });
}

export async function removeFaixaPreco(empresaId: string, templateId: string, faixaId: string) {
  await assertTemplateDaEmpresa(empresaId, templateId);
  return prisma.faixaPrecoTemplate.delete({ where: { id: faixaId, produtoTemplateId: templateId } });
}

/**
 * Importa um template pronto da biblioteca (catálogo estático de itens comuns
 * do setor) para agilizar o cadastro — cria o ProdutoTemplate e, para cada
 * insumo/serviço/máquina que ele referencia, reaproveita um já existente na
 * empresa com o mesmo nome ou cria um novo a partir do preset. Tudo em uma
 * transação: se algo falhar no meio, nada fica criado pela metade.
 */
export async function importarTemplateBiblioteca(empresaId: string, chave: string) {
  const preset = BIBLIOTECA_TEMPLATES.find((t) => t.chave === chave);
  if (!preset) throw new Error("Item de biblioteca não encontrado");

  return prisma.$transaction(async (tx) => {
    const jaExiste = await tx.produtoTemplate.findFirst({ where: { empresaId, nome: preset.nome } });
    if (jaExiste) throw new Error(`Você já tem um template chamado "${preset.nome}"`);

    const template = await tx.produtoTemplate.create({
      data: {
        empresaId,
        nome: preset.nome,
        categoria: preset.categoria,
        unidadeBase: preset.unidadeBase,
        descricao: preset.descricao ?? null,
        precoMercadoReferenciaCentavos: preset.precoMercadoReferenciaCentavos ?? null,
        precoMercadoAtualizadoEm: preset.precoMercadoReferenciaCentavos != null ? new Date() : null,
      },
    });

    for (const ref of preset.insumos) {
      const bibInsumo = BIBLIOTECA_MATERIAIS.find((i) => i.nome === ref.nome);
      if (!bibInsumo) continue;
      let insumo = await tx.insumo.findFirst({ where: { empresaId, nome: bibInsumo.nome } });
      if (!insumo) {
        insumo = await tx.insumo.create({
          data: {
            empresaId,
            nome: bibInsumo.nome,
            unidadeMedida: bibInsumo.unidadeMedida,
            custoUnitarioCentavos: bibInsumo.custoUnitarioCentavos,
            percentualPerda: bibInsumo.percentualPerda,
            larguraBobinaMetros: bibInsumo.larguraBobinaMetros ?? null,
          },
        });
      }
      await tx.composicaoInsumo.create({
        data: { produtoTemplateId: template.id, insumoId: insumo.id, quantidadePorUnidadeBase: ref.quantidadePorUnidadeBase },
      });
    }

    for (const ref of preset.servicos) {
      const bibServico = BIBLIOTECA_SERVICOS.find((s) => s.nome === ref.nome);
      if (!bibServico) continue;
      let servico = await tx.servicoProducao.findFirst({ where: { empresaId, nome: bibServico.nome } });
      if (!servico) {
        let maquinaId: string | null = null;
        if (bibServico.maquinaSugerida) {
          let maquina = await tx.maquina.findFirst({ where: { empresaId, nome: bibServico.maquinaSugerida } });
          if (!maquina) {
            const bibMaquina = BIBLIOTECA_MAQUINAS.find((m) => m.nome === bibServico.maquinaSugerida);
            if (bibMaquina) {
              const custoHoraCalculadoCentavos = calcularCustoHoraMaquina({
                valorAquisicaoCentavos: bibMaquina.valorAquisicaoCentavos ?? null,
                vidaUtilMeses: bibMaquina.vidaUtilMeses ?? null,
                custoManutencaoMensalCentavos: bibMaquina.custoManutencaoMensalCentavos,
                horasProdutivasMes: bibMaquina.horasProdutivasMes,
              });
              maquina = await tx.maquina.create({
                data: {
                  empresaId,
                  nome: bibMaquina.nome,
                  valorAquisicaoCentavos: bibMaquina.valorAquisicaoCentavos ?? null,
                  vidaUtilMeses: bibMaquina.vidaUtilMeses ?? null,
                  custoManutencaoMensalCentavos: bibMaquina.custoManutencaoMensalCentavos,
                  horasProdutivasMes: bibMaquina.horasProdutivasMes,
                  custoHoraCalculadoCentavos,
                },
              });
            }
          }
          maquinaId = maquina?.id ?? null;
        }
        servico = await tx.servicoProducao.create({
          data: {
            empresaId,
            nome: bibServico.nome,
            maquinaId,
            tempoPadraoMinutos: bibServico.tempoPadraoMinutos,
            unidadeReferencia: bibServico.unidadeReferencia,
            custoMaoDeObraHoraCentavos: bibServico.custoMaoDeObraHoraCentavos,
          },
        });
      }
      await tx.composicaoServico.create({
        data: { produtoTemplateId: template.id, servicoId: servico.id, quantidadePorUnidadeBase: ref.quantidadePorUnidadeBase },
      });
    }

    return template;
  });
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

// ============ SUGESTÃO DE CADASTRO DE INSUMO COM IA ============

/**
 * A partir de uma descrição livre do material, pede à IA para extrair os campos do cadastro
 * de Insumo — nunca decide percentualPerda/estoque, que ficam com o default do formulário
 * para o usuário ajustar depois de revisar.
 */
export async function sugerirCadastroInsumo(
  empresaId: string,
  descricao: string,
): Promise<{ insumo: SugestaoInsumo } | { erro: string }> {
  const config = await paraOpenAIConfig(empresaId);
  if (!config) return { erro: "Assistência de IA não configurada." };

  const resultado = await chamarOpenAIEstruturado<{ insumo: SugestaoInsumo }>(config, {
    systemPrompt:
      "Você ajuda a cadastrar um material (insumo) de uma empresa de comunicação visual a partir de uma " +
      "descrição livre em português. Extraia: nome (curto, sem o preço no texto), unidadeMedida " +
      '("M2" para materiais vendidos por área/bobina como lona e vinil, "ML" para metro linear, ' +
      '"UNIDADE" para itens contados, "KG" ou "L" quando aplicável), custoUnitarioCentavos (o preço ' +
      "mencionado, convertido para centavos — ex.: R$3,20 vira 320), e larguraBobinaMetros só quando o " +
      "material claramente vem em rolo/bobina com largura informada (senão null).",
    userPrompt: descricao,
    jsonSchema: {
      name: "sugestao_insumo",
      schema: {
        type: "object",
        properties: {
          insumo: {
            type: "object",
            properties: {
              nome: { type: "string" },
              unidadeMedida: { type: "string", enum: ["M2", "ML", "UNIDADE", "KG", "L"] },
              custoUnitarioCentavos: { type: "integer" },
              larguraBobinaMetros: { type: ["number", "null"] },
            },
            required: ["nome", "unidadeMedida", "custoUnitarioCentavos", "larguraBobinaMetros"],
            additionalProperties: false,
          },
        },
        required: ["insumo"],
        additionalProperties: false,
      },
    },
  });

  if (!resultado.success || !resultado.data) {
    return { erro: resultado.error ?? "Não foi possível gerar a sugestão." };
  }

  const validado = sugestaoInsumoResponseSchema.safeParse(resultado.data);
  if (!validado.success) {
    return { erro: "A IA retornou um formato inesperado." };
  }
  return validado.data;
}
