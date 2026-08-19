export type OrientacaoEmenda = "VERTICAL" | "HORIZONTAL";

export interface PecaNesting {
  /** Identificador único desta peça (ex.: `${orcamentoItemId}-${indiceUnidade}`). */
  id: string;
  ordemProducaoId: string;
  ordemNumero: number;
  descricao: string;
  larguraMetros: number;
  alturaMetros: number;
  /**
   * Obrigatório apenas quando largura E altura excedem a largura da bobina —
   * nesse caso não há orientação possível sem emendar, e o usuário escolhe
   * qual dimensão fica alinhada à largura da bobina (e é dividida em tiras).
   */
  emendaEscolhida?: OrientacaoEmenda;
}

export interface SegmentoColocado {
  id: string;
  pecaId: string;
  ordemProducaoId: string;
  ordemNumero: number;
  descricao: string;
  /** Posição ao longo da largura da bobina, em metros. */
  x: number;
  /** Posição ao longo do comprimento da bobina, em metros. */
  y: number;
  /** Largura do segmento no eixo da bobina (m), sempre ≤ largura da bobina. */
  largura: number;
  /** Extensão do segmento ao longo do comprimento da bobina (m). */
  comprimento: number;
  emenda: OrientacaoEmenda | null;
  segmentoIndice: number;
  totalSegmentos: number;
}

export interface ResultadoNesting {
  larguraBobina: number;
  comprimentoTotalMetros: number;
  areaTotalM2: number;
  areaUtilM2: number;
  aproveitamentoPercentual: number;
  segmentos: SegmentoColocado[];
  pecasComEmenda: string[];
  pecasPendentesEmenda: string[];
}
