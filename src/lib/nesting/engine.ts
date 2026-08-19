import type { OrientacaoEmenda, PecaNesting, ResultadoNesting, SegmentoColocado } from "./types";

/**
 * Uma peça precisa de emenda quando NENHUMA orientação (normal ou girada 90°)
 * cabe dentro da largura da bobina — ou seja, largura E altura excedem a bobina.
 * Quando só uma dimensão excede, a peça simplesmente é girada, sem emenda.
 */
export function precisaEscolhaDeEmenda(peca: Pick<PecaNesting, "larguraMetros" | "alturaMetros">, larguraBobina: number): boolean {
  return peca.larguraMetros > larguraBobina && peca.alturaMetros > larguraBobina;
}

interface RetanguloBruto {
  pecaId: string;
  ordemProducaoId: string;
  ordemNumero: number;
  descricao: string;
  largura: number;
  comprimento: number;
  emenda: OrientacaoEmenda | null;
  segmentoIndice: number;
  totalSegmentos: number;
}

function dividirEmSegmentos(
  dimensaoNaBobina: number,
  dimensaoLivre: number,
  larguraBobina: number,
): { largura: number; comprimento: number }[] {
  const numSegmentos = Math.max(1, Math.ceil(dimensaoNaBobina / larguraBobina));
  const larguraSegmento = dimensaoNaBobina / numSegmentos;
  return Array.from({ length: numSegmentos }, () => ({ largura: larguraSegmento, comprimento: dimensaoLivre }));
}

/**
 * Converte cada peça em um ou mais retângulos (largura ≤ bobina) prontos para
 * o empacotamento, aplicando rotação automática ou a emenda escolhida.
 */
function normalizarPeca(peca: PecaNesting, larguraBobina: number): RetanguloBruto[] {
  const { larguraMetros: largura, alturaMetros: altura } = peca;

  let segmentosBrutos: { largura: number; comprimento: number }[];
  let emenda: OrientacaoEmenda | null = null;

  if (largura <= larguraBobina) {
    segmentosBrutos = [{ largura, comprimento: altura }];
  } else if (altura <= larguraBobina) {
    segmentosBrutos = [{ largura: altura, comprimento: largura }];
  } else if (peca.emendaEscolhida === "VERTICAL") {
    emenda = "VERTICAL";
    segmentosBrutos = dividirEmSegmentos(largura, altura, larguraBobina);
  } else if (peca.emendaEscolhida === "HORIZONTAL") {
    emenda = "HORIZONTAL";
    segmentosBrutos = dividirEmSegmentos(altura, largura, larguraBobina);
  } else {
    return [];
  }

  return segmentosBrutos.map((seg, i) => ({
    pecaId: peca.id,
    ordemProducaoId: peca.ordemProducaoId,
    ordemNumero: peca.ordemNumero,
    descricao: peca.descricao,
    largura: seg.largura,
    comprimento: seg.comprimento,
    emenda,
    segmentoIndice: i + 1,
    totalSegmentos: segmentosBrutos.length,
  }));
}

interface Prateleira {
  y: number;
  altura: number;
  larguraUsada: number;
}

/**
 * Empacota os retângulos na bobina usando First-Fit Decreasing Height (FFDH):
 * ordena por comprimento decrescente e encaixa cada peça na primeira
 * "prateleira" (linha) com espaço, ou abre uma prateleira nova. É uma
 * heurística simples e previsível — não é o empacotamento ótimo, mas dá uma
 * estimativa de comprimento de bobina realista e fácil de entender/ajustar.
 */
export function calcularLayoutBobina(pecas: PecaNesting[], larguraBobina: number): ResultadoNesting {
  if (larguraBobina <= 0) {
    throw new Error("Largura da bobina deve ser maior que zero");
  }

  const pecasPendentesEmenda = pecas
    .filter((p) => precisaEscolhaDeEmenda(p, larguraBobina) && !p.emendaEscolhida)
    .map((p) => p.id);

  const retangulos = pecas.flatMap((p) => normalizarPeca(p, larguraBobina));
  const pecasComEmenda = Array.from(new Set(retangulos.filter((r) => r.emenda).map((r) => r.pecaId)));

  const ordenados = [...retangulos].sort((a, b) => b.comprimento - a.comprimento);

  const prateleiras: Prateleira[] = [];
  const segmentos: SegmentoColocado[] = [];

  for (const ret of ordenados) {
    let prateleira = prateleiras.find((p) => p.larguraUsada + ret.largura <= larguraBobina + 1e-9);
    if (!prateleira) {
      prateleira = { y: prateleiras.reduce((acc, p) => acc + p.altura, 0), altura: ret.comprimento, larguraUsada: 0 };
      prateleiras.push(prateleira);
    }

    segmentos.push({
      id: `${ret.pecaId}-${ret.segmentoIndice}`,
      pecaId: ret.pecaId,
      ordemProducaoId: ret.ordemProducaoId,
      ordemNumero: ret.ordemNumero,
      descricao: ret.descricao,
      x: prateleira.larguraUsada,
      y: prateleira.y,
      largura: ret.largura,
      comprimento: ret.comprimento,
      emenda: ret.emenda,
      segmentoIndice: ret.segmentoIndice,
      totalSegmentos: ret.totalSegmentos,
    });

    prateleira.larguraUsada += ret.largura;
  }

  const comprimentoTotalMetros = prateleiras.reduce((acc, p) => acc + p.altura, 0);
  const areaUtilM2 = retangulos.reduce((acc, r) => acc + r.largura * r.comprimento, 0);
  const areaTotalM2 = larguraBobina * comprimentoTotalMetros;
  const aproveitamentoPercentual = areaTotalM2 > 0 ? areaUtilM2 / areaTotalM2 : 0;

  return {
    larguraBobina,
    comprimentoTotalMetros,
    areaTotalM2,
    areaUtilM2,
    aproveitamentoPercentual,
    segmentos,
    pecasComEmenda,
    pecasPendentesEmenda,
  };
}
