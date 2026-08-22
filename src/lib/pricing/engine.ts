import type {
  CalcularItemInput,
  ResultadoCalculoItem,
  MaquinaCustoHoraInput,
  ConfiguracaoPrecificacaoCalc,
  CategorizacaoCustosInput,
  CategorizacaoCustos,
  FaixaPrecoCalc,
} from "./types";

/** Soma das 3 taxas percentuais que compõem o preço final sobre o preço de venda. */
export function taxaTotalPercentual(config: ConfiguracaoPrecificacaoCalc): number {
  return config.margemLucro + config.impostoPercentual + config.comissaoVendedor;
}

/**
 * Valida se a soma de margem + imposto + comissão é menor que 100%.
 * Acima disso o preço de venda (custo / (1 - taxas)) tende a infinito ou fica negativo.
 */
export function validarTaxas(config: ConfiguracaoPrecificacaoCalc): { valido: boolean; mensagem?: string } {
  const taxa = taxaTotalPercentual(config);
  if (taxa >= 1) {
    return {
      valido: false,
      mensagem: "A soma de margem de lucro, imposto e comissão deve ser menor que 100%.",
    };
  }
  return { valido: true };
}

/**
 * Calcula o custo-hora de uma máquina a partir de depreciação + manutenção,
 * ratado pelas horas produtivas mensais estimadas.
 */
export function calcularCustoHoraMaquina(input: MaquinaCustoHoraInput): number {
  const depreciacaoMensal =
    input.valorAquisicaoCentavos && input.vidaUtilMeses
      ? input.valorAquisicaoCentavos / input.vidaUtilMeses
      : 0;
  const custoMensalTotal = depreciacaoMensal + input.custoManutencaoMensalCentavos;
  if (input.horasProdutivasMes <= 0) return 0;
  return Math.round(custoMensalTotal / input.horasProdutivasMes);
}

/**
 * Motor de precificação: função pura, sem acesso a banco de dados.
 * Recebe a composição (materiais + serviços) de um ProdutoTemplate já resolvida
 * e a quantidade total na unidade base do produto (ex.: m² totais), e devolve o
 * detalhamento de custo e o preço de venda final.
 */
export function calcularItem(input: CalcularItemInput): ResultadoCalculoItem {
  const { composicaoInsumos, composicaoServicos, quantidadeUnidadeBase, config, dimensoes } = input;

  let custoMateriaisCentavos = 0;
  for (const ci of composicaoInsumos) {
    const quantidadeBruta = quantidadeUnidadeBase * ci.quantidadePorUnidadeBase;
    // Perda por encaixe na largura da bobina: quando o insumo é vendido em
    // rolo (larguraBobinaMetros) e conhecemos a largura real da peça, a área
    // efetivamente consumida do rolo é largura-do-rolo × altura, ratada pelo
    // número de peças que cabem lado a lado — não a área nominal da peça.
    // Isso captura a sobra de tecido/lona que o % de perda fixo não vê.
    // Sem essas dimensões, o cálculo cai no comportamento anterior (só %perda).
    let quantidade = quantidadeBruta;
    if (dimensoes && ci.insumo.larguraBobinaMetros && dimensoes.larguraMetros > 0) {
      const pecasPorLargura = Math.max(1, Math.floor(ci.insumo.larguraBobinaMetros / dimensoes.larguraMetros));
      const areaBrutaPorPeca = (ci.insumo.larguraBobinaMetros * dimensoes.alturaMetros) / pecasPorLargura;
      quantidade = areaBrutaPorPeca * dimensoes.quantidadePecas * ci.quantidadePorUnidadeBase;
    }
    const comPerda = quantidade * (1 + ci.insumo.percentualPerda);
    custoMateriaisCentavos += comPerda * ci.insumo.custoUnitarioCentavos;
  }
  custoMateriaisCentavos = Math.round(custoMateriaisCentavos);

  const areaM2Total = dimensoes ? dimensoes.larguraMetros * dimensoes.alturaMetros * dimensoes.quantidadePecas : 0;

  let custoMaoDeObraCentavos = 0;
  let custoMaquinaCentavos = 0;
  let custoConsumiveisCentavos = 0;
  for (const cs of composicaoServicos) {
    const tempoTotalMinutos =
      cs.servico.unidadeReferencia === "FIXO"
        ? cs.quantidadePorUnidadeBase
        : quantidadeUnidadeBase * cs.quantidadePorUnidadeBase;
    const horas = tempoTotalMinutos / 60;
    custoMaoDeObraCentavos += horas * cs.servico.custoMaoDeObraHoraCentavos;
    if (cs.servico.maquina) {
      custoMaquinaCentavos += horas * cs.servico.maquina.custoHoraCalculadoCentavos;
      if (cs.servico.maquina.custoTintaPorM2Centavos && areaM2Total > 0) {
        custoConsumiveisCentavos += areaM2Total * cs.servico.maquina.custoTintaPorM2Centavos;
      }
    }
  }
  custoMaoDeObraCentavos = Math.round(custoMaoDeObraCentavos);
  custoMaquinaCentavos = Math.round(custoMaquinaCentavos);
  custoConsumiveisCentavos = Math.round(custoConsumiveisCentavos);

  const custoDiretoCentavos =
    custoMateriaisCentavos + custoMaoDeObraCentavos + custoMaquinaCentavos + custoConsumiveisCentavos;
  const custoTotalCentavos = Math.round(custoDiretoCentavos * (1 + config.overheadPercentual));
  const overheadCentavos = custoTotalCentavos - custoDiretoCentavos;

  let precoTotalCentavos: number;
  let lucroCentavos: number;
  let impostoCentavos: number;
  let comissaoCentavos: number;

  if (input.precoManualPorUnidadeBaseCentavos != null) {
    // Faixa de preço por quantidade: o preço vem fixado por unidade base, não da
    // fórmula de margem — lucro vira residual, igual ao item de venda direta.
    precoTotalCentavos = Math.round(input.precoManualPorUnidadeBaseCentavos * quantidadeUnidadeBase);
    impostoCentavos = Math.round(precoTotalCentavos * config.impostoPercentual);
    comissaoCentavos = Math.round(precoTotalCentavos * config.comissaoVendedor);
    lucroCentavos = precoTotalCentavos - custoTotalCentavos - impostoCentavos - comissaoCentavos;
  } else {
    const taxa = taxaTotalPercentual(config);
    const { valido } = validarTaxas(config);
    precoTotalCentavos = valido ? Math.round(custoTotalCentavos / (1 - taxa)) : custoTotalCentavos;

    // Valor em R$ de cada taxa sobre o preço final — custoTotal + estes 3 = precoTotal.
    lucroCentavos = Math.round(precoTotalCentavos * config.margemLucro);
    impostoCentavos = Math.round(precoTotalCentavos * config.impostoPercentual);
    comissaoCentavos = precoTotalCentavos - custoTotalCentavos - lucroCentavos - impostoCentavos;
  }

  return {
    custoMateriaisCentavos,
    custoMaoDeObraCentavos,
    custoMaquinaCentavos,
    custoConsumiveisCentavos,
    custoDiretoCentavos,
    overheadCentavos,
    custoTotalCentavos,
    precoTotalCentavos,
    lucroCentavos,
    impostoCentavos,
    comissaoCentavos,
  };
}

/** Área em m² a partir de largura/altura (metros) e quantidade de peças. */
export function calcularAreaM2(largura: number, altura: number, quantidade: number): number {
  return largura * altura * quantidade;
}

/**
 * Encontra a faixa de preço por quantidade cujo intervalo [quantidadeMinima,
 * quantidadeMaxima] cobre a quantidade informada — usada para aplicar desconto
 * progressivo por volume (ex.: 1 a 5 m² a R$50/m², 5,01 a 10 m² a R$45/m²...).
 * quantidadeMaxima null = sem limite superior. Retorna null se nenhuma faixa
 * cobrir a quantidade (ex.: template sem faixas cadastradas).
 */
export function encontrarFaixaPreco(faixas: FaixaPrecoCalc[], quantidade: number): FaixaPrecoCalc | null {
  return (
    faixas.find(
      (f) => quantidade >= f.quantidadeMinima && (f.quantidadeMaxima == null || quantidade <= f.quantidadeMaxima),
    ) ?? null
  );
}

/**
 * Distribui um custo adicional (frete, hora homem etc. marcado para "diluir
 * nos itens") proporcionalmente ao preço de cada item, em vez de aparecer
 * como linha própria no orçamento — o cliente só vê o preço dos itens já
 * embutindo o custo, sem uma linha extra chamando atenção. O custo em si
 * continua contabilizado à parte (categorizarCustos) para a margem real bater
 * certo; isto só redistribui o lado da receita. O último item absorve a
 * sobra do arredondamento para o total bater exatamente com custoDiluirCentavos.
 */
export function diluirCustoNosItens<T extends { precoTotalCentavos: number; quantidade: number }>(
  itens: T[],
  custoDiluirCentavos: number,
): { precoTotalCentavos: number; precoUnitarioCentavos: number }[] {
  if (itens.length === 0) return [];
  if (custoDiluirCentavos <= 0) {
    return itens.map((item) => ({
      precoTotalCentavos: item.precoTotalCentavos,
      precoUnitarioCentavos: Math.round(item.precoTotalCentavos / item.quantidade),
    }));
  }

  const subtotalCentavos = itens.reduce((soma, item) => soma + item.precoTotalCentavos, 0);
  let acumuladoCentavos = 0;

  return itens.map((item, index) => {
    const ultimo = index === itens.length - 1;
    const parcelaCentavos = ultimo
      ? custoDiluirCentavos - acumuladoCentavos
      : Math.round(
          (subtotalCentavos > 0 ? item.precoTotalCentavos / subtotalCentavos : 1 / itens.length) *
            custoDiluirCentavos,
        );
    acumuladoCentavos += parcelaCentavos;

    const precoTotalCentavos = item.precoTotalCentavos + parcelaCentavos;
    return { precoTotalCentavos, precoUnitarioCentavos: Math.round(precoTotalCentavos / item.quantidade) };
  });
}

/**
 * Calcula um item de "venda direta" (avulso, sem ProdutoTemplate) — usado para
 * revenda de terceiros ou serviços pontuais fora do motor de composição.
 * Custo e preço são informados manualmente (por unidade); não recebe rateio de
 * overhead, já que não passa pela produção interna. Mesma forma de retorno de
 * calcularItem para poder ser exibido pelos mesmos componentes de UI.
 */
export function calcularItemVendaDireta(
  custoUnitarioCentavos: number,
  precoUnitarioCentavos: number,
  quantidade: number,
  config: { margemLucro: number; impostoPercentual: number },
): ResultadoCalculoItem {
  const custoTotalCentavos = Math.round(custoUnitarioCentavos * quantidade);
  const precoTotalCentavos = Math.round(precoUnitarioCentavos * quantidade);
  const lucroCentavos = Math.round(precoTotalCentavos * config.margemLucro);
  const impostoCentavos = Math.round(precoTotalCentavos * config.impostoPercentual);
  const comissaoCentavos = precoTotalCentavos - custoTotalCentavos - lucroCentavos - impostoCentavos;

  return {
    custoMateriaisCentavos: custoTotalCentavos,
    custoMaoDeObraCentavos: 0,
    custoMaquinaCentavos: 0,
    custoConsumiveisCentavos: 0,
    custoDiretoCentavos: custoTotalCentavos,
    overheadCentavos: 0,
    custoTotalCentavos,
    precoTotalCentavos,
    lucroCentavos,
    impostoCentavos,
    comissaoCentavos,
  };
}

/**
 * Margem sugerida a partir de um preço de referência externo (preço de mercado
 * em Salvador, digitado manualmente pelo usuário) comparado ao custo já
 * calculado de um template — não participa de calcularItem, é só para
 * exibição/comparação na tela de composição. Mesma convenção de "markup sobre
 * o preço" usada em calcularItem: lucro é fração do preço, não do custo.
 * Separa a margem bruta (antes de imposto e comissão) da margem líquida — o
 * número comparável a config.margemLucroPadrao, que já exclui os dois.
 */
export function calcularMargemSugerida(
  custoTotalCentavos: number,
  precoReferenciaCentavos: number,
  config: { impostoPercentual: number; comissaoVendedor: number },
): {
  lucroBrutoCentavos: number;
  margemBrutaPercentual: number;
  impostoCentavos: number;
  comissaoCentavos: number;
  lucroLiquidoCentavos: number;
  margemLiquidaPercentual: number;
} {
  const lucroBrutoCentavos = precoReferenciaCentavos - custoTotalCentavos;
  const impostoCentavos = Math.round(precoReferenciaCentavos * config.impostoPercentual);
  const comissaoCentavos = Math.round(precoReferenciaCentavos * config.comissaoVendedor);
  const lucroLiquidoCentavos = lucroBrutoCentavos - impostoCentavos - comissaoCentavos;
  return {
    lucroBrutoCentavos,
    margemBrutaPercentual: precoReferenciaCentavos > 0 ? lucroBrutoCentavos / precoReferenciaCentavos : 0,
    impostoCentavos,
    comissaoCentavos,
    lucroLiquidoCentavos,
    margemLiquidaPercentual: precoReferenciaCentavos > 0 ? lucroLiquidoCentavos / precoReferenciaCentavos : 0,
  };
}

/**
 * Reabre o detalhamento (overhead/lucro/imposto/comissão) de um OrcamentoItem
 * já persistido, a partir dos totais gravados + das taxas gravadas no
 * orçamento — sem precisar reconsultar a composição do template. Usado nas
 * telas que exibem um orçamento já criado (não recalcula custo, só decompõe
 * os valores que já foram calculados e congelados na criação).
 */
export function decomporItemPersistido(
  item: {
    custoMateriaisCentavos: number;
    custoMaoDeObraCentavos: number;
    custoMaquinaCentavos: number;
    custoConsumiveisCentavos?: number;
    custoTotalCentavos: number;
    precoTotalCentavos: number;
  },
  taxas: { margemLucro: number; impostoPercentual: number },
): { overheadCentavos: number; lucroCentavos: number; impostoCentavos: number; comissaoCentavos: number } {
  const custoDiretoCentavos =
    item.custoMateriaisCentavos +
    item.custoMaoDeObraCentavos +
    item.custoMaquinaCentavos +
    (item.custoConsumiveisCentavos ?? 0);
  const overheadCentavos = item.custoTotalCentavos - custoDiretoCentavos;
  const lucroCentavos = Math.round(item.precoTotalCentavos * taxas.margemLucro);
  const impostoCentavos = Math.round(item.precoTotalCentavos * taxas.impostoPercentual);
  const comissaoCentavos = item.precoTotalCentavos - item.custoTotalCentavos - lucroCentavos - impostoCentavos;
  return { overheadCentavos, lucroCentavos, impostoCentavos, comissaoCentavos };
}

/**
 * Reclassifica os custos de um orçamento nas categorias do gráfico de
 * composição (matéria-prima, mão de obra, custo fixo, tarifas financeiras,
 * comissões internas/externas, tributos, terceirizados, desconto) e fecha a
 * margem líquida como o resto — igual à mesma lógica de "sobra fecha o
 * total" usada em calcularItem/decomporItemPersistido. Hora-homem entra
 * como mão de obra extra; "custos diversos" (frete especial etc.) entram
 * como terceirizados, já que são custos externos ao trabalho em si.
 */
export function categorizarCustos(input: CategorizacaoCustosInput): CategorizacaoCustos {
  const materiaPrimaCentavos = input.custoMateriaisCentavos + (input.custoConsumiveisCentavos ?? 0);
  const maoDeObraCentavos = input.custoMaoDeObraCentavos + input.custoMaquinaCentavos + input.horaHomemCentavos;
  const custoFixoCentavos = input.overheadCentavos;
  const tributosCentavos = input.impostoCentavos;
  const terceirizadosCentavos = input.custosDiversosCentavos;

  const somaConhecidaCentavos =
    materiaPrimaCentavos +
    maoDeObraCentavos +
    custoFixoCentavos +
    input.tarifaFinanceiraCentavos +
    input.comissoesInternasCentavos +
    input.comissoesExternasCentavos +
    tributosCentavos +
    terceirizadosCentavos;
  const margemLiquidaCentavos = input.totalCentavos - somaConhecidaCentavos;

  return {
    materiaPrimaCentavos,
    custoFixoCentavos,
    maoDeObraCentavos,
    tarifasFinanceirasCentavos: input.tarifaFinanceiraCentavos,
    comissoesInternasCentavos: input.comissoesInternasCentavos,
    comissoesExternasCentavos: input.comissoesExternasCentavos,
    tributosCentavos,
    terceirizadosCentavos,
    descontoCentavos: input.descontoCentavos,
    margemLiquidaCentavos,
  };
}

/**
 * Quanto desse orçamento sobra internamente (custo fixo recuperado + mão de
 * obra própria utilizada + lucro) para ajudar a pagar o custo fixo mensal da
 * empresa, e que fração disso representa sobre o total do mês.
 */
export function calcularContribuicaoCustoFixo(
  categorizacao: CategorizacaoCustos,
  custoFixoMensalEmpresaCentavos: number,
): { contribuicaoCentavos: number; percentualDoMensal: number } {
  const contribuicaoCentavos =
    categorizacao.custoFixoCentavos + categorizacao.maoDeObraCentavos + categorizacao.margemLiquidaCentavos;
  const percentualDoMensal =
    custoFixoMensalEmpresaCentavos > 0 ? contribuicaoCentavos / custoFixoMensalEmpresaCentavos : 0;
  return { contribuicaoCentavos, percentualDoMensal };
}
