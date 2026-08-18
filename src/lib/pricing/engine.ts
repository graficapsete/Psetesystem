import type {
  CalcularItemInput,
  ResultadoCalculoItem,
  MaquinaCustoHoraInput,
  ConfiguracaoPrecificacaoCalc,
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
  const { composicaoInsumos, composicaoServicos, quantidadeUnidadeBase, config } = input;

  let custoMateriaisCentavos = 0;
  for (const ci of composicaoInsumos) {
    const quantidade = quantidadeUnidadeBase * ci.quantidadePorUnidadeBase;
    const comPerda = quantidade * (1 + ci.insumo.percentualPerda);
    custoMateriaisCentavos += comPerda * ci.insumo.custoUnitarioCentavos;
  }
  custoMateriaisCentavos = Math.round(custoMateriaisCentavos);

  let custoMaoDeObraCentavos = 0;
  let custoMaquinaCentavos = 0;
  for (const cs of composicaoServicos) {
    const tempoTotalMinutos =
      cs.servico.unidadeReferencia === "FIXO"
        ? cs.quantidadePorUnidadeBase
        : quantidadeUnidadeBase * cs.quantidadePorUnidadeBase;
    const horas = tempoTotalMinutos / 60;
    custoMaoDeObraCentavos += horas * cs.servico.custoMaoDeObraHoraCentavos;
    if (cs.servico.maquina) {
      custoMaquinaCentavos += horas * cs.servico.maquina.custoHoraCalculadoCentavos;
    }
  }
  custoMaoDeObraCentavos = Math.round(custoMaoDeObraCentavos);
  custoMaquinaCentavos = Math.round(custoMaquinaCentavos);

  const custoDiretoCentavos = custoMateriaisCentavos + custoMaoDeObraCentavos + custoMaquinaCentavos;
  const custoTotalCentavos = Math.round(custoDiretoCentavos * (1 + config.overheadPercentual));

  const taxa = taxaTotalPercentual(config);
  const { valido } = validarTaxas(config);
  const precoTotalCentavos = valido ? Math.round(custoTotalCentavos / (1 - taxa)) : custoTotalCentavos;

  return {
    custoMateriaisCentavos,
    custoMaoDeObraCentavos,
    custoMaquinaCentavos,
    custoDiretoCentavos,
    custoTotalCentavos,
    precoTotalCentavos,
  };
}

/** Área em m² a partir de largura/altura (metros) e quantidade de peças. */
export function calcularAreaM2(largura: number, altura: number, quantidade: number): number {
  return largura * altura * quantidade;
}
