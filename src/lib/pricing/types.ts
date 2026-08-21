export type UnidadeReferenciaServico = "POR_M2" | "POR_UNIDADE" | "POR_METRO_LINEAR" | "FIXO";

export interface InsumoCalc {
  custoUnitarioCentavos: number;
  percentualPerda: number;
  /** Largura da bobina (m), quando o insumo é comprado em rolo — habilita o cálculo de perda por encaixe (nesting). */
  larguraBobinaMetros?: number | null;
}

export interface ComposicaoInsumoCalc {
  quantidadePorUnidadeBase: number;
  insumo: InsumoCalc;
}

export interface MaquinaCalc {
  custoHoraCalculadoCentavos: number;
  /** Custo de tinta/consumíveis por m² impresso — null/undefined para máquinas sem impressão (plotter de corte etc.). */
  custoTintaPorM2Centavos?: number | null;
}

/** Dimensões reais da peça cortada — usadas para a perda por encaixe na largura da bobina e para o custo de tinta por m². */
export interface DimensoesItemCalc {
  larguraMetros: number;
  alturaMetros: number;
  quantidadePecas: number;
}

export interface ServicoCalc {
  custoMaoDeObraHoraCentavos: number;
  unidadeReferencia: UnidadeReferenciaServico;
  maquina: MaquinaCalc | null;
}

export interface ComposicaoServicoCalc {
  /** Minutos por unidade base do produto, ou minutos fixos totais se o serviço for unidadeReferencia="FIXO". */
  quantidadePorUnidadeBase: number;
  servico: ServicoCalc;
}

export interface ConfiguracaoPrecificacaoCalc {
  margemLucro: number;
  impostoPercentual: number;
  comissaoVendedor: number;
  overheadPercentual: number;
}

export interface CalcularItemInput {
  composicaoInsumos: ComposicaoInsumoCalc[];
  composicaoServicos: ComposicaoServicoCalc[];
  /** Quantidade total na unidade base do produto (ex.: m² totais, ou nº de unidades totais). */
  quantidadeUnidadeBase: number;
  config: ConfiguracaoPrecificacaoCalc;
  /** Largura/altura/qtd. de peças reais — opcional; quando informado, habilita perda por encaixe na bobina e custo de tinta por m². */
  dimensoes?: DimensoesItemCalc;
  /**
   * Preço de venda por unidade base (ex.: R$/m²) vindo de uma faixa de preço por
   * quantidade do template — quando informado, substitui o preço derivado da
   * margem/imposto/comissão configurados (o custo continua calculado normalmente;
   * lucro/imposto/comissão passam a ser residuais sobre este preço, igual à venda direta).
   */
  precoManualPorUnidadeBaseCentavos?: number;
}

/** Uma faixa de preço por quantidade de um ProdutoTemplate — ex.: de 5,01 a 10 m², R$ 38,00/m². */
export interface FaixaPrecoCalc {
  quantidadeMinima: number;
  /** null = sem limite superior (última faixa). */
  quantidadeMaxima: number | null;
  precoVendaCentavos: number;
}

export interface ResultadoCalculoItem {
  custoMateriaisCentavos: number;
  custoMaoDeObraCentavos: number;
  custoMaquinaCentavos: number;
  /** Custo de tinta/consumíveis das máquinas de impressão usadas — já incluído no custoDiretoCentavos. */
  custoConsumiveisCentavos: number;
  custoDiretoCentavos: number;
  /** Rateio de custo fixo (overheadPercentual sobre o custo direto) — já incluído no custoTotalCentavos. */
  overheadCentavos: number;
  custoTotalCentavos: number;
  precoTotalCentavos: number;
  /** Valor em R$ (centavos) de cada taxa, calculado sobre precoTotalCentavos — custoTotal + estes 3 = precoTotal. */
  lucroCentavos: number;
  impostoCentavos: number;
  comissaoCentavos: number;
}

export interface MaquinaCustoHoraInput {
  valorAquisicaoCentavos: number | null;
  vidaUtilMeses: number | null;
  custoManutencaoMensalCentavos: number;
  horasProdutivasMes: number;
}

export interface CategorizacaoCustosInput {
  custoMateriaisCentavos: number;
  custoConsumiveisCentavos?: number;
  custoMaoDeObraCentavos: number;
  custoMaquinaCentavos: number;
  overheadCentavos: number;
  impostoCentavos: number;
  comissoesInternasCentavos: number;
  comissoesExternasCentavos: number;
  tarifaFinanceiraCentavos: number;
  horaHomemCentavos: number;
  custosDiversosCentavos: number;
  descontoCentavos: number;
  totalCentavos: number;
}

export interface CategorizacaoCustos {
  materiaPrimaCentavos: number;
  custoFixoCentavos: number;
  maoDeObraCentavos: number;
  tarifasFinanceirasCentavos: number;
  comissoesInternasCentavos: number;
  comissoesExternasCentavos: number;
  tributosCentavos: number;
  terceirizadosCentavos: number;
  descontoCentavos: number;
  margemLiquidaCentavos: number;
}
