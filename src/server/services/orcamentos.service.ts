import { randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import {
  calcularItem,
  calcularItemVendaDireta,
  calcularAreaM2,
  validarTaxas,
  diluirCustoNosItens,
  encontrarFaixaPreco,
} from "@/lib/pricing/engine";
import type { OrcamentoInput } from "@/lib/validators/orcamento.schema";
import type { UnidadeReferenciaServico } from "@/lib/pricing/types";
import { formatCentavos } from "@/lib/utils";
import { dispararAutomacao } from "@/server/services/whatsapp.service";
import { chamarOpenAIEstruturado, paraOpenAIConfig } from "@/server/services/openai.service";
import { sugestaoItensOrcamentoSchema, type SugestaoItemOrcamento, type SugestaoItensOrcamento } from "@/lib/validators/ia.schema";

type PapelSessao = "ADMIN" | "VENDEDOR" | "PRODUCAO" | "FINANCEIRO";

export function listOrcamentos(empresaId: string) {
  return prisma.orcamento.findMany({
    where: { empresaId },
    include: {
      cliente: { select: { nome: true, telefone: true, celular: true } },
      vendedor: { select: { id: true, nome: true } },
      itens: {
        take: 1,
        orderBy: { id: "asc" },
        select: { descricao: true, produtoTemplate: { select: { nome: true } } },
      },
      _count: { select: { visualizacoes: true, eventos: true } },
      visualizacoes: { orderBy: { visualizadoEm: "desc" }, take: 1, select: { visualizadoEm: true } },
      eventos: { orderBy: { criadoEm: "desc" }, take: 1 },
    },
    orderBy: { numero: "desc" },
  });
}

/** Lista leve de orçamentos de um cliente específico — usado no painel de contexto da tela de Conversas. */
export function listOrcamentosPorCliente(empresaId: string, clienteId: string) {
  return prisma.orcamento.findMany({
    where: { empresaId, clienteId },
    select: { id: true, numero: true, status: true, totalCentavos: true },
    orderBy: { numero: "desc" },
  });
}

export async function atualizarClassificacaoOrcamento(
  empresaId: string,
  id: string,
  classificacao: string,
) {
  const orcamento = await prisma.orcamento.findFirst({ where: { id, empresaId } });
  if (!orcamento) throw new Error("Orçamento não encontrado");
  return prisma.orcamento.update({
    where: { id },
    data: { classificacao: classificacao as never },
  });
}

export async function criarEventoOrcamento(
  empresaId: string,
  orcamentoId: string,
  data: { tipo: string; descricao: string },
  criadoPorNome: string,
) {
  const orcamento = await prisma.orcamento.findFirst({ where: { id: orcamentoId, empresaId } });
  if (!orcamento) throw new Error("Orçamento não encontrado");
  return prisma.orcamentoEvento.create({
    data: {
      orcamentoId,
      tipo: data.tipo as never,
      descricao: data.descricao,
      criadoPorNome,
    },
  });
}

export async function listEventosOrcamento(empresaId: string, orcamentoId: string) {
  const orcamento = await prisma.orcamento.findFirst({ where: { id: orcamentoId, empresaId } });
  if (!orcamento) throw new Error("Orçamento não encontrado");
  return prisma.orcamentoEvento.findMany({
    where: { orcamentoId },
    orderBy: { criadoEm: "desc" },
  });
}

export function getOrcamento(empresaId: string, id: string) {
  return prisma.orcamento.findFirst({
    where: { id, empresaId },
    include: {
      cliente: { select: { id: true, nome: true, documento: true, celular: true, telefone: true } },
      vendedor: { select: { id: true, nome: true } },
      atendente: { select: { id: true, nome: true } },
      enderecoEntrega: true,
      formaPagamentoRef: { select: { id: true, nome: true } },
      // orderBy explícito: precisamos casar item a item entre duas consultas
      // separadas (antes/depois) ao recalcular com custos atuais — os IDs são
      // cuid v1 (ordenável por criação), então isso garante a mesma ordem nas duas.
      itens: { orderBy: { id: "asc" }, include: { produtoTemplate: { select: { nome: true, unidadeBase: true } } } },
      comissionados: { include: { funcionario: { select: { id: true, nome: true } } } },
      custosAdicionais: { orderBy: { criadoEm: "asc" } },
      arquivos: { orderBy: { criadoEm: "desc" }, include: { enviadoPor: { select: { id: true, nome: true } } } },
      ordemProducao: { select: { id: true, numero: true } },
      _count: { select: { visualizacoes: true, eventos: true } },
      visualizacoes: { orderBy: { visualizadoEm: "desc" }, take: 1, select: { visualizadoEm: true } },
      eventos: { orderBy: { criadoEm: "desc" }, take: 1 },
    },
  });
}

/**
 * Reconstrói o `OrcamentoInput` (formato do formulário) a partir de um orçamento
 * salvo — mesma lógica usada para pré-preencher a tela de edição. Para itens de
 * venda direta (sem template), recupera custoManualCentavos/precoManualCentavos
 * a partir dos campos já computados: é determinístico porque
 * `calcularItemVendaDireta` grava custoManual direto em custoMateriaisCentavos e
 * precoManual direto em precoUnitarioCentavos, então o round-trip não perde nada.
 */
export function orcamentoParaOrcamentoInput(orcamento: NonNullable<Awaited<ReturnType<typeof getOrcamento>>>): OrcamentoInput {
  return {
    clienteId: orcamento.clienteId,
    vendedorId: orcamento.vendedorId,
    atendenteId: orcamento.atendenteId ?? "",
    enderecoEntregaId: orcamento.enderecoEntregaId ?? "",
    validadeDias: orcamento.validadeDias,
    observacoes: orcamento.observacoes ?? "",
    observacoesProducao: orcamento.observacoesProducao ?? "",
    observacoesFinanceiro: orcamento.observacoesFinanceiro ?? "",
    trabalho: orcamento.trabalho ?? "",
    logistica: orcamento.logistica ?? "",
    campanha: orcamento.campanha ?? "",
    formaPagamentoId: orcamento.formaPagamentoId ?? "",
    formaPagamento: orcamento.formaPagamento ?? "",
    condicoesPagamento: orcamento.condicoesPagamento ?? "",
    tipoFaturamento: orcamento.tipoFaturamento ?? "",
    margemLucro: orcamento.margemLucro,
    impostoPercentual: orcamento.impostoPercentual,
    comissaoPercentual: orcamento.comissaoPercentual,
    overheadPercentual: orcamento.overheadPercentual,
    tarifaFinanceiraPercentual: orcamento.tarifaFinanceiraPercentual,
    descontoCentavos: orcamento.descontoCentavos,
    itens: orcamento.itens.map((i) => ({
      produtoTemplateId: i.produtoTemplateId ?? "",
      descricao: i.descricao,
      quantidade: i.quantidade,
      largura: i.largura ?? undefined,
      altura: i.altura ?? undefined,
      custoManualCentavos: i.produtoTemplateId ? undefined : Math.round(i.custoMateriaisCentavos / i.quantidade),
      precoManualCentavos: i.produtoTemplateId ? undefined : i.precoUnitarioCentavos,
    })),
    comissionados: orcamento.comissionados.map((c) => ({
      funcionarioId: c.funcionarioId ?? "",
      nomeExterno: c.nomeExterno ?? "",
      tipo: c.tipo as "INTERNA" | "EXTERNA",
      percentual: c.percentual,
    })),
    custosAdicionais: orcamento.custosAdicionais.map((c) => ({
      tipo: c.tipo as "DIVERSO" | "HORA_HOMEM",
      descricao: c.descricao,
      horas: c.horas ?? undefined,
      valorHoraCentavos: c.valorHoraCentavos ?? undefined,
      valorCentavos: c.valorCentavos,
      diluirNosItens: c.diluirNosItens,
    })),
  };
}

/**
 * Recalcula um orçamento em rascunho com os custos atuais de insumo/máquina —
 * mesma margem/imposto/comissão/desconto configurados, sem tocar em itens de
 * venda direta (não têm fonte viva de custo pra atualizar). Reaproveita
 * `updateOrcamento` inteiro (piso de preço, diluição, comissionados, faixas de
 * preço) em vez de duplicar a lógica de cálculo.
 */
export async function recalcularOrcamento(empresaId: string, id: string, papel: PapelSessao) {
  const antes = await getOrcamento(empresaId, id);
  if (!antes) throw new Error("Orçamento não encontrado");
  if (antes.status !== "RASCUNHO") {
    throw new Error("Só é possível recalcular orçamentos em rascunho.");
  }

  const input = orcamentoParaOrcamentoInput(antes);
  const depois = await updateOrcamento(empresaId, id, input, papel);

  const itensAlterados =
    antes.itens.length === depois.itens.length
      ? depois.itens
          .map((atual, i) => ({ atual, anterior: antes.itens[i] }))
          .filter(({ atual, anterior }) => atual.custoTotalCentavos !== anterior.custoTotalCentavos)
          .map(({ atual, anterior }) => ({
            descricao: atual.descricao,
            custoAntesCentavos: anterior.custoTotalCentavos,
            custoDepoisCentavos: atual.custoTotalCentavos,
            precoAntesCentavos: anterior.precoTotalCentavos,
            precoDepoisCentavos: atual.precoTotalCentavos,
          }))
      : [];

  return {
    orcamento: depois,
    diff: {
      itensAlteradosCount: itensAlterados.length,
      itensAlterados,
      totalAntesCentavos: antes.totalCentavos,
      totalDepoisCentavos: depois.totalCentavos,
    },
  };
}

async function proximoNumeroOrcamento(empresaId: string): Promise<number> {
  const ultimo = await prisma.orcamento.findFirst({
    where: { empresaId },
    orderBy: { numero: "desc" },
    select: { numero: true },
  });
  return (ultimo?.numero ?? 0) + 1;
}

/** Recalcula cada item a partir do template + composição usando o motor de precificação — nunca confia em preços vindos do cliente. */
async function calcularItensOrcamento(
  empresaId: string,
  itens: OrcamentoInput["itens"],
  config: { margemLucro: number; impostoPercentual: number; comissaoVendedor: number; overheadPercentual: number },
) {
  return Promise.all(
    itens.map(async (item) => {
      if (!item.produtoTemplateId) {
        // Item de "venda direta" (avulso, sem template) — custo/preço vêm do
        // vendedor, não do motor de composição, e não recebem overhead.
        const resultado = calcularItemVendaDireta(
          item.custoManualCentavos ?? 0,
          item.precoManualCentavos!,
          item.quantidade,
          config,
        );
        return {
          produtoTemplateId: null,
          descricao: item.descricao,
          quantidade: item.quantidade,
          largura: null,
          altura: null,
          areaM2: null,
          custoMateriaisCentavos: resultado.custoMateriaisCentavos,
          custoMaoDeObraCentavos: resultado.custoMaoDeObraCentavos,
          custoMaquinaCentavos: resultado.custoMaquinaCentavos,
          custoConsumiveisCentavos: resultado.custoConsumiveisCentavos,
          custoTotalCentavos: resultado.custoTotalCentavos,
          precoUnitarioCentavos: item.precoManualCentavos!,
          precoTotalCentavos: resultado.precoTotalCentavos,
        };
      }

      const template = await prisma.produtoTemplate.findFirst({
        where: { id: item.produtoTemplateId, empresaId },
        include: {
          composicaoInsumos: { include: { insumo: true } },
          composicaoServicos: { include: { servico: { include: { maquina: true } } } },
          faixasPreco: true,
        },
      });
      if (!template) throw new Error("Template de produto não encontrado");

      const areaM2 =
        template.unidadeBase === "M2" && item.largura && item.altura
          ? calcularAreaM2(item.largura, item.altura, item.quantidade)
          : null;
      const quantidadeUnidadeBase = areaM2 ?? item.quantidade;
      const faixaAplicada = encontrarFaixaPreco(template.faixasPreco, quantidadeUnidadeBase);

      const resultado = calcularItem({
        composicaoInsumos: template.composicaoInsumos.map((ci) => ({
          quantidadePorUnidadeBase: ci.quantidadePorUnidadeBase,
          insumo: {
            custoUnitarioCentavos: ci.insumo.custoUnitarioCentavos,
            percentualPerda: ci.insumo.percentualPerda,
            larguraBobinaMetros: ci.insumo.larguraBobinaMetros,
          },
        })),
        composicaoServicos: template.composicaoServicos.map((cs) => ({
          quantidadePorUnidadeBase: cs.quantidadePorUnidadeBase,
          servico: {
            custoMaoDeObraHoraCentavos: cs.servico.custoMaoDeObraHoraCentavos,
            unidadeReferencia: cs.servico.unidadeReferencia as UnidadeReferenciaServico,
            maquina: cs.servico.maquina
              ? {
                  custoHoraCalculadoCentavos: cs.servico.maquina.custoHoraCalculadoCentavos,
                  custoTintaPorM2Centavos: cs.servico.maquina.custoTintaPorM2Centavos,
                }
              : null,
          },
        })),
        quantidadeUnidadeBase,
        config,
        dimensoes:
          item.largura && item.altura
            ? { larguraMetros: item.largura, alturaMetros: item.altura, quantidadePecas: item.quantidade }
            : undefined,
        precoManualPorUnidadeBaseCentavos: faixaAplicada?.precoVendaCentavos,
      });

      return {
        produtoTemplateId: template.id,
        descricao: item.descricao,
        quantidade: item.quantidade,
        largura: item.largura ?? null,
        altura: item.altura ?? null,
        areaM2,
        custoMateriaisCentavos: resultado.custoMateriaisCentavos,
        custoMaoDeObraCentavos: resultado.custoMaoDeObraCentavos,
        custoMaquinaCentavos: resultado.custoMaquinaCentavos,
        custoConsumiveisCentavos: resultado.custoConsumiveisCentavos,
        custoTotalCentavos: resultado.custoTotalCentavos,
        precoUnitarioCentavos: Math.round(resultado.precoTotalCentavos / item.quantidade),
        precoTotalCentavos: resultado.precoTotalCentavos,
      };
    }),
  );
}

async function validarAtendenteEEndereco(empresaId: string, data: OrcamentoInput) {
  // Nunca confia em IDs relacionados vindos do cliente sem confirmar que pertencem
  // a esta empresa (atendente) ou a este cliente (endereço de entrega) — mesma
  // regra já aplicada ao produtoTemplateId em calcularItensOrcamento.
  const atendenteId = data.atendenteId || null;
  if (atendenteId) {
    const atendente = await prisma.funcionario.findFirst({ where: { id: atendenteId, empresaId } });
    if (!atendente) throw new Error("Atendente não encontrado");
  }
  const enderecoEntregaId = data.enderecoEntregaId || null;
  if (enderecoEntregaId) {
    const endereco = await prisma.clienteEndereco.findFirst({
      where: { id: enderecoEntregaId, clienteId: data.clienteId },
    });
    if (!endereco) throw new Error("Endereço de entrega não encontrado");
  }
  return { atendenteId, enderecoEntregaId };
}

async function montarComissionados(empresaId: string, data: OrcamentoInput) {
  return Promise.all(
    (data.comissionados ?? []).map(async (c) => {
      if (c.tipo === "INTERNA") {
        const funcionario = await prisma.funcionario.findFirst({
          where: { id: c.funcionarioId, empresaId },
        });
        if (!funcionario) throw new Error("Funcionário comissionado não encontrado");
        return { funcionarioId: funcionario.id, nomeExterno: null, tipo: c.tipo, percentual: c.percentual };
      }
      return { funcionarioId: null, nomeExterno: c.nomeExterno || null, tipo: c.tipo, percentual: c.percentual };
    }),
  );
}

// Para HORA_HOMEM o valor total nunca vem do cliente — é sempre recalculado
// aqui a partir de horas × valor da hora, para não confiar em um total
// divergente enviado pelo formulário.
function montarCustosAdicionais(data: OrcamentoInput) {
  return (data.custosAdicionais ?? []).map((c) => ({
    tipo: c.tipo,
    descricao: c.descricao,
    horas: c.tipo === "HORA_HOMEM" ? (c.horas ?? 0) : null,
    valorHoraCentavos: c.tipo === "HORA_HOMEM" ? (c.valorHoraCentavos ?? 0) : null,
    valorCentavos: c.tipo === "HORA_HOMEM" ? Math.round((c.horas ?? 0) * (c.valorHoraCentavos ?? 0)) : c.valorCentavos,
    diluirNosItens: c.diluirNosItens ?? false,
  }));
}

/**
 * O vendedor escolhe, por custo adicional, se ele aparece como linha própria
 * no orçamento (custosVisiveisCentavos, somado direto ao total) ou se é
 * diluído proporcionalmente no preço dos itens (para o cliente não ver uma
 * linha extra) — nos dois casos o valor é efetivamente cobrado, só muda como
 * aparece no documento. Sem isso os custos adicionais nunca eram somados ao
 * total faturado, só entravam na conta de margem/piso de preço.
 */
function aplicarCustosAdicionaisAoTotal<T extends { precoTotalCentavos: number; quantidade: number }>(
  itensCalculados: T[],
  custosAdicionaisCriar: { valorCentavos: number; diluirNosItens: boolean }[],
) {
  const custosVisiveisCentavos = custosAdicionaisCriar
    .filter((c) => !c.diluirNosItens)
    .reduce((soma, c) => soma + c.valorCentavos, 0);
  const custosDiluirCentavos = custosAdicionaisCriar
    .filter((c) => c.diluirNosItens)
    .reduce((soma, c) => soma + c.valorCentavos, 0);

  const ajustes = diluirCustoNosItens(itensCalculados, custosDiluirCentavos);
  const itensFinais = itensCalculados.map((item, i) => ({
    ...item,
    precoTotalCentavos: ajustes[i].precoTotalCentavos,
    precoUnitarioCentavos: ajustes[i].precoUnitarioCentavos,
  }));

  const subtotalCentavos = itensFinais.reduce((soma, i) => soma + i.precoTotalCentavos, 0);
  return { itensFinais, subtotalCentavos, custosVisiveisCentavos };
}

/**
 * Piso de preço: o total faturado (já líquido do desconto) não pode ficar
 * abaixo do custo total estimado do orçamento. Um VENDEDOR é bloqueado; só um
 * ADMIN pode salvar mesmo assim (venda estratégica abaixo do custo,
 * retenção de cliente etc.) — mesmo padrão já usado no limite de desconto.
 */
function verificarPisoDePreco(totalCentavos: number, custoTotalGeralCentavos: number, papel: PapelSessao) {
  if (totalCentavos >= custoTotalGeralCentavos || papel === "ADMIN") return;
  throw new Error(
    `O preço final (${formatCentavos(totalCentavos)}) ficaria abaixo do custo total estimado (${formatCentavos(custoTotalGeralCentavos)}) — peça para um administrador salvar assim, ou ajuste o desconto/itens.`,
  );
}

export async function createOrcamento(empresaId: string, data: OrcamentoInput, papel: PapelSessao) {
  const config = {
    margemLucro: data.margemLucro,
    impostoPercentual: data.impostoPercentual,
    comissaoVendedor: data.comissaoPercentual,
    overheadPercentual: data.overheadPercentual,
  };
  const { valido, mensagem } = validarTaxas(config);
  if (!valido) throw new Error(mensagem);

  const itensCalculados = await calcularItensOrcamento(empresaId, data.itens, config);
  const custosAdicionaisCriar = montarCustosAdicionais(data);
  const { itensFinais, subtotalCentavos, custosVisiveisCentavos } = aplicarCustosAdicionaisAoTotal(
    itensCalculados,
    custosAdicionaisCriar,
  );
  const totalCentavos = Math.max(0, subtotalCentavos + custosVisiveisCentavos - data.descontoCentavos);
  const custoTotalGeralCentavos =
    itensCalculados.reduce((soma, i) => soma + i.custoTotalCentavos, 0) +
    custosAdicionaisCriar.reduce((soma, c) => soma + c.valorCentavos, 0);
  verificarPisoDePreco(totalCentavos, custoTotalGeralCentavos, papel);

  const numero = await proximoNumeroOrcamento(empresaId);
  const { atendenteId, enderecoEntregaId } = await validarAtendenteEEndereco(empresaId, data);
  const comissionadosCriar = await montarComissionados(empresaId, data);

  return prisma.orcamento.create({
    data: {
      empresaId,
      clienteId: data.clienteId,
      vendedorId: data.vendedorId,
      atendenteId,
      conversaId: data.conversaId || null,
      enderecoEntregaId,
      numero,
      validadeDias: data.validadeDias,
      observacoes: data.observacoes || null,
      observacoesProducao: data.observacoesProducao || null,
      observacoesFinanceiro: data.observacoesFinanceiro || null,
      trabalho: data.trabalho || null,
      logistica: data.logistica || null,
      campanha: data.campanha || null,
      formaPagamentoId: data.formaPagamentoId || null,
      formaPagamento: data.formaPagamento || null,
      condicoesPagamento: data.condicoesPagamento || null,
      tipoFaturamento: data.tipoFaturamento || null,
      margemLucro: data.margemLucro,
      impostoPercentual: data.impostoPercentual,
      comissaoPercentual: data.comissaoPercentual,
      overheadPercentual: data.overheadPercentual,
      tarifaFinanceiraPercentual: data.tarifaFinanceiraPercentual,
      subtotalCentavos,
      descontoCentavos: data.descontoCentavos,
      totalCentavos,
      itens: { create: itensFinais },
      comissionados: { create: comissionadosCriar },
      custosAdicionais: { create: custosAdicionaisCriar },
    },
    include: { itens: true, comissionados: true, custosAdicionais: true },
  });
}

/**
 * Edita um orçamento existente — permitido em qualquer status, exceto
 * CONVERTIDO (a partir daí já existem Ordem de Produção e contas a
 * receber/comissão gerados a partir dos dados atuais, e editar o orçamento
 * depois disso criaria uma divergência silenciosa com o que já foi gerado).
 * Editar um orçamento ENVIADO/APROVADO não reverte o status — é o vendedor
 * corrigindo o que já foi combinado (item, forma de pagamento etc.), não uma
 * nova proposta; para preservar o que o cliente já viu, use
 * criarNovaVersaoOrcamento. Recalcula tudo do zero com o motor de
 * precificação, exatamente como createOrcamento, e substitui itens,
 * comissionados e custos adicionais dentro de uma transação.
 */
export async function updateOrcamento(empresaId: string, id: string, data: OrcamentoInput, papel: PapelSessao) {
  const existente = await prisma.orcamento.findFirst({ where: { id, empresaId } });
  if (!existente) throw new Error("Orçamento não encontrado");
  if (existente.status === "CONVERTIDO") {
    throw new Error(
      "Este orçamento já foi convertido em Ordem de Produção e não pode mais ser editado — crie uma nova versão.",
    );
  }

  const config = {
    margemLucro: data.margemLucro,
    impostoPercentual: data.impostoPercentual,
    comissaoVendedor: data.comissaoPercentual,
    overheadPercentual: data.overheadPercentual,
  };
  const { valido, mensagem } = validarTaxas(config);
  if (!valido) throw new Error(mensagem);

  const itensCalculados = await calcularItensOrcamento(empresaId, data.itens, config);
  const custosAdicionaisCriar = montarCustosAdicionais(data);
  const { itensFinais, subtotalCentavos, custosVisiveisCentavos } = aplicarCustosAdicionaisAoTotal(
    itensCalculados,
    custosAdicionaisCriar,
  );
  const totalCentavos = Math.max(0, subtotalCentavos + custosVisiveisCentavos - data.descontoCentavos);
  const custoTotalGeralCentavos =
    itensCalculados.reduce((soma, i) => soma + i.custoTotalCentavos, 0) +
    custosAdicionaisCriar.reduce((soma, c) => soma + c.valorCentavos, 0);
  verificarPisoDePreco(totalCentavos, custoTotalGeralCentavos, papel);

  const { atendenteId, enderecoEntregaId } = await validarAtendenteEEndereco(empresaId, data);
  const comissionadosCriar = await montarComissionados(empresaId, data);

  return prisma.$transaction(async (tx) => {
    await tx.orcamentoItem.deleteMany({ where: { orcamentoId: id } });
    await tx.orcamentoComissionado.deleteMany({ where: { orcamentoId: id } });
    await tx.orcamentoCustoAdicional.deleteMany({ where: { orcamentoId: id } });

    await tx.orcamento.update({
      where: { id },
      data: {
        clienteId: data.clienteId,
        vendedorId: data.vendedorId,
        atendenteId,
        enderecoEntregaId,
        validadeDias: data.validadeDias,
        observacoes: data.observacoes || null,
        observacoesProducao: data.observacoesProducao || null,
        observacoesFinanceiro: data.observacoesFinanceiro || null,
        trabalho: data.trabalho || null,
        logistica: data.logistica || null,
        campanha: data.campanha || null,
        formaPagamentoId: data.formaPagamentoId || null,
        formaPagamento: data.formaPagamento || null,
        condicoesPagamento: data.condicoesPagamento || null,
        tipoFaturamento: data.tipoFaturamento || null,
        margemLucro: data.margemLucro,
        impostoPercentual: data.impostoPercentual,
        comissaoPercentual: data.comissaoPercentual,
        overheadPercentual: data.overheadPercentual,
        tarifaFinanceiraPercentual: data.tarifaFinanceiraPercentual,
        subtotalCentavos,
        descontoCentavos: data.descontoCentavos,
        totalCentavos,
      },
    });

    // Nested `create` dentro de um `update()` exige a forma relacional
    // (`produtoTemplate: { connect }`) em vez do FK escalar — createMany
    // separado evita essa ambiguidade e é o mesmo padrão para as 3 tabelas.
    if (itensFinais.length > 0) {
      await tx.orcamentoItem.createMany({ data: itensFinais.map((i) => ({ ...i, orcamentoId: id })) });
    }
    if (comissionadosCriar.length > 0) {
      await tx.orcamentoComissionado.createMany({
        data: comissionadosCriar.map((c) => ({ ...c, orcamentoId: id })),
      });
    }
    if (custosAdicionaisCriar.length > 0) {
      await tx.orcamentoCustoAdicional.createMany({
        data: custosAdicionaisCriar.map((c) => ({ ...c, orcamentoId: id })),
      });
    }

    return tx.orcamento.findUniqueOrThrow({
      where: { id },
      include: { itens: { orderBy: { id: "asc" } }, comissionados: true, custosAdicionais: true },
    });
  });
}

/**
 * Cria uma nova versão editável do orçamento, preservando o registro atual
 * intacto (o que o cliente já viu/aprovou não é reescrito). A nova versão
 * nasce em RASCUNHO com número próprio, ligada à raiz original via
 * orcamentoOrigemId — para renegociar um orçamento já enviado/aprovado sem
 * apagar o histórico do que foi combinado antes.
 */
export async function criarNovaVersaoOrcamento(empresaId: string, id: string) {
  const original = await prisma.orcamento.findFirst({
    where: { id, empresaId },
    include: { itens: true, comissionados: true, custosAdicionais: true },
  });
  if (!original) throw new Error("Orçamento não encontrado");

  const numero = await proximoNumeroOrcamento(empresaId);
  const origemId = original.orcamentoOrigemId ?? original.id;

  return prisma.orcamento.create({
    data: {
      empresaId,
      clienteId: original.clienteId,
      vendedorId: original.vendedorId,
      atendenteId: original.atendenteId,
      enderecoEntregaId: original.enderecoEntregaId,
      numero,
      versao: original.versao + 1,
      orcamentoOrigemId: origemId,
      status: "RASCUNHO",
      classificacao: original.classificacao,
      validadeDias: original.validadeDias,
      observacoes: original.observacoes,
      observacoesProducao: original.observacoesProducao,
      observacoesFinanceiro: original.observacoesFinanceiro,
      trabalho: original.trabalho,
      logistica: original.logistica,
      campanha: original.campanha,
      formaPagamentoId: original.formaPagamentoId,
      formaPagamento: original.formaPagamento,
      condicoesPagamento: original.condicoesPagamento,
      tipoFaturamento: original.tipoFaturamento,
      margemLucro: original.margemLucro,
      impostoPercentual: original.impostoPercentual,
      comissaoPercentual: original.comissaoPercentual,
      overheadPercentual: original.overheadPercentual,
      tarifaFinanceiraPercentual: original.tarifaFinanceiraPercentual,
      subtotalCentavos: original.subtotalCentavos,
      descontoCentavos: original.descontoCentavos,
      totalCentavos: original.totalCentavos,
      itens: {
        create: original.itens.map((i) => ({
          produtoTemplateId: i.produtoTemplateId,
          descricao: i.descricao,
          quantidade: i.quantidade,
          largura: i.largura,
          altura: i.altura,
          areaM2: i.areaM2,
          custoMateriaisCentavos: i.custoMateriaisCentavos,
          custoMaoDeObraCentavos: i.custoMaoDeObraCentavos,
          custoMaquinaCentavos: i.custoMaquinaCentavos,
          custoConsumiveisCentavos: i.custoConsumiveisCentavos,
          custoTotalCentavos: i.custoTotalCentavos,
          precoUnitarioCentavos: i.precoUnitarioCentavos,
          precoTotalCentavos: i.precoTotalCentavos,
        })),
      },
      comissionados: {
        create: original.comissionados.map((c) => ({
          funcionarioId: c.funcionarioId,
          nomeExterno: c.nomeExterno,
          tipo: c.tipo,
          percentual: c.percentual,
        })),
      },
      custosAdicionais: {
        create: original.custosAdicionais.map((c) => ({
          tipo: c.tipo,
          descricao: c.descricao,
          horas: c.horas,
          valorHoraCentavos: c.valorHoraCentavos,
          valorCentavos: c.valorCentavos,
          diluirNosItens: c.diluirNosItens,
        })),
      },
    },
  });
}

const TRANSICOES: Record<string, string[]> = {
  RASCUNHO: ["ENVIADO"],
  ENVIADO: ["APROVADO", "REJEITADO"],
  APROVADO: ["CONVERTIDO"],
};

export async function atualizarStatusOrcamento(
  empresaId: string,
  id: string,
  novoStatus: string,
  papel: "ADMIN" | "VENDEDOR" | "PRODUCAO" | "FINANCEIRO",
  origin?: string,
) {
  const orcamento = await prisma.orcamento.findFirst({
    where: { id, empresaId },
    include: { cliente: { select: { nome: true, telefone: true, celular: true } } },
  });
  if (!orcamento) throw new Error("Orçamento não encontrado");

  const permitido = TRANSICOES[orcamento.status]?.includes(novoStatus);
  if (!permitido) {
    throw new Error(`Não é possível mudar de ${orcamento.status} para ${novoStatus}`);
  }

  // Desconto acima do limite configurado só pode ser aprovado por ADMIN — antes
  // qualquer VENDEDOR aprovava o próprio desconto, por maior que fosse.
  if (novoStatus === "APROVADO" && papel !== "ADMIN" && orcamento.subtotalCentavos > 0) {
    const config = await prisma.configuracaoPrecificacao.findUnique({ where: { empresaId } });
    const limite = config?.limiteDescontoAprovacaoPercentual ?? 0.15;
    const descontoPercentual = orcamento.descontoCentavos / orcamento.subtotalCentavos;
    if (descontoPercentual > limite) {
      throw new Error(
        `Desconto de ${(descontoPercentual * 100).toFixed(1)}% acima do limite de ${(limite * 100).toFixed(0)}% — peça para um administrador aprovar este orçamento`,
      );
    }
  }

  const atualizado = await prisma.orcamento.update({
    where: { id },
    data: {
      status: novoStatus as never,
      aprovadoEm: novoStatus === "APROVADO" ? new Date() : orcamento.aprovadoEm,
    },
  });

  if (novoStatus === "ENVIADO") {
    const link = origin ? `${origin}/orcamento/${await gerarLinkPublico(empresaId, id)}` : "";
    await dispararAutomacao(empresaId, "ORCAMENTO_ENVIADO", orcamento.cliente.celular || orcamento.cliente.telefone, {
      cliente: orcamento.cliente.nome,
      numero: String(orcamento.numero),
      total: formatCentavos(orcamento.totalCentavos),
      link,
    });
  }

  return atualizado;
}

/**
 * Converte um orçamento aprovado em Ordem de Produção, colocando-a na
 * primeira coluna do quadro Kanban de PCP da empresa (provisionado
 * automaticamente na criação da empresa).
 */
export async function converterEmOrdemProducao(empresaId: string, orcamentoId: string) {
  return prisma.$transaction(async (tx) => {
    const orcamento = await tx.orcamento.findFirst({
      where: { id: orcamentoId, empresaId },
      include: {
        comissionados: { include: { funcionario: { select: { nome: true } } } },
        formaPagamentoRef: true,
      },
    });
    if (!orcamento) throw new Error("Orçamento não encontrado");
    if (orcamento.status !== "APROVADO") throw new Error("Só é possível converter orçamentos aprovados");

    const board = await tx.kanbanBoard.findFirst({
      where: { empresaId, tipo: "PCP" },
      include: { colunas: { orderBy: { ordem: "asc" }, take: 1 } },
    });
    if (!board || board.colunas.length === 0) {
      throw new Error("Quadro de PCP não encontrado para esta empresa");
    }

    const ultima = await tx.ordemProducao.findFirst({
      where: { empresaId },
      orderBy: { numero: "desc" },
      select: { numero: true },
    });
    const numero = (ultima?.numero ?? 0) + 1;

    const ordemProducao = await tx.ordemProducao.create({
      data: {
        empresaId,
        orcamentoId,
        boardId: board.id,
        colunaId: board.colunas[0].id,
        numero,
      },
    });

    await tx.orcamento.update({ where: { id: orcamentoId }, data: { status: "CONVERTIDO" } });

    // Sem forma de pagamento cadastrada, mantém o comportamento legado: parcela
    // única com vencimento D+30. Com forma selecionada, gera as parcelas segundo
    // as regras cadastradas — o valor total é dividido em partes iguais, com o
    // centavo residual (da divisão não exata) absorvido pela última parcela.
    const forma = orcamento.formaPagamentoRef;
    const numeroParcelas = forma?.numeroParcelasPadrao ?? 1;
    const intervaloDias = forma?.intervaloDiasParcelas ?? 30;
    const prazoPrimeiraDias = forma?.prazoPrimeiroVencimentoDias ?? 30;

    const valorParcelaBase = Math.floor(orcamento.totalCentavos / numeroParcelas);
    for (let i = 0; i < numeroParcelas; i++) {
      const dataVencimentoParcela = new Date();
      dataVencimentoParcela.setDate(dataVencimentoParcela.getDate() + prazoPrimeiraDias + i * intervaloDias);
      const ultima = i === numeroParcelas - 1;
      const valorCentavos = ultima
        ? orcamento.totalCentavos - valorParcelaBase * (numeroParcelas - 1)
        : valorParcelaBase;

      await tx.contaReceber.create({
        data: {
          empresaId,
          clienteId: orcamento.clienteId,
          orcamentoId,
          descricao:
            numeroParcelas > 1
              ? `Orçamento #${orcamento.numero} — Parcela ${i + 1}/${numeroParcelas}`
              : `Orçamento #${orcamento.numero}`,
          valorCentavos,
          dataVencimento: dataVencimentoParcela,
          numeroParcela: i + 1,
          totalParcelas: numeroParcelas,
        },
      });
    }

    // Comissão configurada no orçamento vira Conta a Pagar de verdade — antes ficava
    // só exibida como percentual, sem nenhum lançamento financeiro correspondente.
    // Usa o vencimento da 1ª parcela do cliente como referência, independente de
    // quantas parcelas o pagamento do cliente tiver.
    const dataVencimentoComissao = new Date();
    dataVencimentoComissao.setDate(dataVencimentoComissao.getDate() + prazoPrimeiraDias);
    for (const comissionado of orcamento.comissionados) {
      const nome = comissionado.tipo === "INTERNA" ? comissionado.funcionario?.nome : comissionado.nomeExterno;
      if (!nome) continue;
      const valorCentavos = Math.round(orcamento.totalCentavos * comissionado.percentual);
      if (valorCentavos <= 0) continue;
      await tx.contaPagar.create({
        data: {
          empresaId,
          descricao: `Comissão de ${nome} — Orçamento #${orcamento.numero}`,
          categoria: "Comissão",
          valorCentavos,
          dataVencimento: dataVencimentoComissao,
        },
      });
    }

    return ordemProducao;
  });
}

export function getOrcamentoParaPdf(empresaId: string, id: string) {
  return prisma.orcamento.findFirst({
    where: { id, empresaId },
    include: {
      empresa: { select: { nomeFantasia: true, razaoSocial: true, cnpj: true, telefone: true, email: true } },
      cliente: { select: { nome: true, documento: true } },
      vendedor: { select: { nome: true } },
      formaPagamentoRef: { select: { nome: true } },
      itens: true,
    },
  });
}

export async function gerarLinkPublico(empresaId: string, id: string): Promise<string> {
  const orcamento = await prisma.orcamento.findFirst({ where: { id, empresaId } });
  if (!orcamento) throw new Error("Orçamento não encontrado");
  if (orcamento.linkPublicoToken) return orcamento.linkPublicoToken;

  const token = randomBytes(24).toString("base64url");
  await prisma.orcamento.update({ where: { id }, data: { linkPublicoToken: token } });
  return token;
}

/**
 * Usado pelas rotas públicas (página de aprovação, PDF e JSON do link público) —
 * por isso os itens usam `select` explícito, nunca `include: true`, para que
 * campos internos de custo (custoMateriaisCentavos etc.) jamais cheguem a um
 * cliente anônimo que só possui o link, mesmo que a UI não os exiba.
 */
export function getOrcamentoPorTokenPublico(token: string) {
  return prisma.orcamento.findUnique({
    where: { linkPublicoToken: token },
    include: {
      empresa: { select: { nomeFantasia: true, razaoSocial: true, cnpj: true, telefone: true, email: true } },
      cliente: { select: { nome: true, documento: true } },
      vendedor: { select: { nome: true } },
      formaPagamentoRef: { select: { nome: true } },
      itens: {
        select: {
          id: true,
          descricao: true,
          quantidade: true,
          largura: true,
          altura: true,
          areaM2: true,
          precoUnitarioCentavos: true,
          precoTotalCentavos: true,
        },
      },
    },
  });
}

export async function registrarVisualizacaoOrcamento(orcamentoId: string) {
  await prisma.orcamentoVisualizacao.create({ data: { orcamentoId } });
}

export async function responderOrcamentoPublico(token: string, aprovado: boolean) {
  const orcamento = await prisma.orcamento.findUnique({
    where: { linkPublicoToken: token },
    include: { cliente: { select: { nome: true, telefone: true, celular: true } } },
  });
  if (!orcamento) throw new Error("Orçamento não encontrado");
  if (orcamento.status !== "ENVIADO") {
    throw new Error("Este orçamento não está mais aguardando aprovação");
  }

  const atualizado = await prisma.orcamento.update({
    where: { id: orcamento.id },
    data: {
      status: aprovado ? "APROVADO" : "REJEITADO",
      aprovadoEm: aprovado ? new Date() : orcamento.aprovadoEm,
      respondidoEm: new Date(),
    },
  });

  if (aprovado) {
    await dispararAutomacao(
      orcamento.empresaId,
      "ORCAMENTO_APROVADO",
      orcamento.cliente.celular || orcamento.cliente.telefone,
      {
        cliente: orcamento.cliente.nome,
        numero: String(orcamento.numero),
        total: formatCentavos(orcamento.totalCentavos),
        link: "",
      },
    );
  }

  return atualizado;
}

// ============ SUGESTÃO DE ITENS COM IA ============

/**
 * A partir de uma descrição livre do que o cliente pediu, pede à IA para identificar quais
 * templates de produto da própria empresa combinam e sugerir quantidade/dimensões — nunca
 * preço ou custo (isso continua sendo calculado exclusivamente por calcularItensOrcamento,
 * de forma determinística, quando o vendedor salvar o orçamento).
 */
export async function sugerirItensOrcamento(
  empresaId: string,
  descricao: string,
): Promise<{ itens: SugestaoItemOrcamento[] } | { erro: string }> {
  const templates = await prisma.produtoTemplate.findMany({
    where: { empresaId, ativo: true },
    select: { id: true, nome: true, categoria: true, unidadeBase: true },
    orderBy: { nome: "asc" },
  });
  if (templates.length === 0) {
    return { erro: "Nenhum produto cadastrado ainda — cadastre templates em Precificação › Templates." };
  }

  const config = await paraOpenAIConfig(empresaId);
  if (!config) return { erro: "Assistência de IA não configurada." };

  const idsValidos = new Set(templates.map((t) => t.id));
  const listaTemplates = templates
    .map((t) => `- id="${t.id}" nome="${t.nome}" categoria="${t.categoria ?? "-"}" unidadeBase="${t.unidadeBase}"`)
    .join("\n");

  const resultado = await chamarOpenAIEstruturado<SugestaoItensOrcamento>(config, {
    systemPrompt:
      "Você ajuda um vendedor de uma empresa de comunicação visual a montar os itens de um orçamento. " +
      "Você recebe uma lista de produtos (templates) já cadastrados na empresa e o pedido do cliente em texto livre. " +
      "Escolha SOMENTE produtos da lista fornecida (use o id exato) que correspondam ao pedido, com a quantidade pedida. " +
      "Se o produto tiver unidadeBase M2, preencha largura e altura em metros quando o cliente informar medidas " +
      "(senão deixe null). Para unidadeBase UNIDADE ou ML, deixe largura e altura null. " +
      "Nunca invente um produto que não está na lista. Se nada do pedido corresponder a nenhum produto da lista, retorne itens vazio.\n\n" +
      `Produtos disponíveis:\n${listaTemplates}`,
    userPrompt: descricao,
    jsonSchema: {
      name: "sugestao_itens_orcamento",
      schema: {
        type: "object",
        properties: {
          itens: {
            type: "array",
            items: {
              type: "object",
              properties: {
                produtoTemplateId: { type: "string", enum: Array.from(idsValidos) },
                descricao: { type: "string" },
                quantidade: { type: "number" },
                largura: { type: ["number", "null"] },
                altura: { type: ["number", "null"] },
              },
              required: ["produtoTemplateId", "descricao", "quantidade", "largura", "altura"],
              additionalProperties: false,
            },
          },
        },
        required: ["itens"],
        additionalProperties: false,
      },
    },
  });

  if (!resultado.success || !resultado.data) {
    return { erro: resultado.error ?? "Não foi possível gerar a sugestão." };
  }

  const validado = sugestaoItensOrcamentoSchema.safeParse(resultado.data);
  if (!validado.success) {
    return { erro: "A IA retornou um formato inesperado." };
  }

  // Defesa extra: mesmo com enum no schema, nunca confiar cegamente num id vindo da IA.
  const itensFiltrados = validado.data.itens.filter((item) => idsValidos.has(item.produtoTemplateId));
  return { itens: itensFiltrados };
}
