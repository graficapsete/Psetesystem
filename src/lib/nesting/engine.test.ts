import { describe, expect, it } from "vitest";
import { calcularLayoutBobina, precisaEscolhaDeEmenda } from "./engine";
import type { PecaNesting } from "./types";

function peca(overrides: Partial<PecaNesting> & Pick<PecaNesting, "id" | "larguraMetros" | "alturaMetros">): PecaNesting {
  return {
    ordemProducaoId: "op-1",
    ordemNumero: 1,
    descricao: "Peça de teste",
    ...overrides,
  };
}

describe("precisaEscolhaDeEmenda", () => {
  it("não precisa quando largura cabe na bobina", () => {
    expect(precisaEscolhaDeEmenda({ larguraMetros: 1, alturaMetros: 5 }, 1.6)).toBe(false);
  });

  it("não precisa quando altura cabe na bobina (peça pode ser girada)", () => {
    expect(precisaEscolhaDeEmenda({ larguraMetros: 5, alturaMetros: 1 }, 1.6)).toBe(false);
  });

  it("precisa quando as duas dimensões excedem a bobina", () => {
    expect(precisaEscolhaDeEmenda({ larguraMetros: 3, alturaMetros: 2.5 }, 1.6)).toBe(true);
  });
});

describe("calcularLayoutBobina", () => {
  it("rejeita largura de bobina inválida", () => {
    expect(() => calcularLayoutBobina([], 0)).toThrow();
  });

  it("empacota uma peça simples sem emenda", () => {
    const resultado = calcularLayoutBobina([peca({ id: "a", larguraMetros: 1, alturaMetros: 2 })], 1.6);
    expect(resultado.segmentos).toHaveLength(1);
    expect(resultado.segmentos[0]).toMatchObject({ largura: 1, comprimento: 2, x: 0, y: 0, emenda: null });
    expect(resultado.comprimentoTotalMetros).toBe(2);
    expect(resultado.pecasComEmenda).toHaveLength(0);
    expect(resultado.pecasPendentesEmenda).toHaveLength(0);
  });

  it("gira automaticamente a peça quando só a altura cabe na bobina", () => {
    const resultado = calcularLayoutBobina([peca({ id: "a", larguraMetros: 2, alturaMetros: 1 })], 1.6);
    expect(resultado.segmentos).toHaveLength(1);
    // largura vira o eixo da bobina (1), o que era largura (2) vira comprimento
    expect(resultado.segmentos[0]).toMatchObject({ largura: 1, comprimento: 2 });
  });

  it("encaixa duas peças lado a lado na mesma prateleira quando cabem juntas", () => {
    const pecas = [
      peca({ id: "a", larguraMetros: 0.8, alturaMetros: 2 }),
      peca({ id: "b", larguraMetros: 0.8, alturaMetros: 2 }),
    ];
    const resultado = calcularLayoutBobina(pecas, 1.6);
    expect(resultado.segmentos).toHaveLength(2);
    expect(resultado.comprimentoTotalMetros).toBe(2);
    const [primeira, segunda] = resultado.segmentos;
    expect(primeira.y).toBe(segunda.y);
    expect(new Set([primeira.x, segunda.x])).toEqual(new Set([0, 0.8]));
  });

  it("abre uma nova prateleira quando a peça não cabe na largura restante", () => {
    const pecas = [
      peca({ id: "a", larguraMetros: 1.2, alturaMetros: 3 }),
      peca({ id: "b", larguraMetros: 1.2, alturaMetros: 2 }),
    ];
    const resultado = calcularLayoutBobina(pecas, 1.6);
    expect(resultado.comprimentoTotalMetros).toBe(5);
  });

  it("marca peça como pendente quando precisa de emenda e nenhuma foi escolhida", () => {
    const resultado = calcularLayoutBobina([peca({ id: "a", larguraMetros: 3, alturaMetros: 2.5 })], 1.6);
    expect(resultado.pecasPendentesEmenda).toEqual(["a"]);
    expect(resultado.segmentos).toHaveLength(0);
  });

  it("divide em segmentos com emenda vertical (corta a largura)", () => {
    const resultado = calcularLayoutBobina(
      [peca({ id: "a", larguraMetros: 3, alturaMetros: 2.5, emendaEscolhida: "VERTICAL" })],
      1.6,
    );
    expect(resultado.pecasComEmenda).toEqual(["a"]);
    expect(resultado.segmentos).toHaveLength(2);
    for (const seg of resultado.segmentos) {
      expect(seg.largura).toBeLessThanOrEqual(1.6);
      expect(seg.comprimento).toBe(2.5);
      expect(seg.emenda).toBe("VERTICAL");
    }
    const larguraTotal = resultado.segmentos.reduce((acc, s) => acc + s.largura, 0);
    expect(larguraTotal).toBeCloseTo(3);
  });

  it("divide em segmentos com emenda horizontal (corta a altura, largura fica livre)", () => {
    const resultado = calcularLayoutBobina(
      [peca({ id: "a", larguraMetros: 3, alturaMetros: 2.5, emendaEscolhida: "HORIZONTAL" })],
      1.6,
    );
    expect(resultado.segmentos).toHaveLength(2);
    for (const seg of resultado.segmentos) {
      expect(seg.largura).toBeLessThanOrEqual(1.6);
      expect(seg.comprimento).toBe(3);
      expect(seg.emenda).toBe("HORIZONTAL");
    }
    const larguraTotal = resultado.segmentos.reduce((acc, s) => acc + s.largura, 0);
    expect(larguraTotal).toBeCloseTo(2.5);
  });

  it("calcula área útil e aproveitamento", () => {
    const resultado = calcularLayoutBobina([peca({ id: "a", larguraMetros: 1.6, alturaMetros: 2 })], 1.6);
    expect(resultado.areaUtilM2).toBe(3.2);
    expect(resultado.areaTotalM2).toBe(3.2);
    expect(resultado.aproveitamentoPercentual).toBe(1);
  });
});
