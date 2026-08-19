export type UnidadeReferenciaServico = "POR_M2" | "POR_UNIDADE" | "POR_METRO_LINEAR" | "FIXO";

export interface InsumoCalc {
  custoUnitarioCentavos: number;
  percentualPerda: number;
}

export interface ComposicaoInsumoCalc {
  quantidadePorUnidadeBase: number;
  insumo: InsumoCalc;
}

export interface MaquinaCalc {
  custoHoraCalculadoCentavos: number;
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
}

export interface ResultadoCalculoItem {
  custoMateriaisCentavos: number;
  custoMaoDeObraCentavos: number;
  custoMaquinaCentavos: number;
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
