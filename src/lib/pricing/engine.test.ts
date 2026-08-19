import { describe, expect, it } from "vitest";
import { calcularItem, calcularCustoHoraMaquina, validarTaxas, calcularAreaM2, decomporItemPersistido } from "./engine";
import type { CalcularItemInput } from "./types";

const configPadrao = {
  margemLucro: 0.3,
  impostoPercentual: 0.08,
  comissaoVendedor: 0.05,
  overheadPercentual: 0.1,
};

describe("calcularAreaM2", () => {
  it("multiplica largura x altura x quantidade", () => {
    expect(calcularAreaM2(2, 1.5, 3)).toBe(9);
  });
});

describe("validarTaxas", () => {
  it("aceita taxas somando menos de 100%", () => {
    expect(validarTaxas(configPadrao).valido).toBe(true);
  });

  it("rejeita taxas somando 100% ou mais", () => {
    const invalido = { margemLucro: 0.5, impostoPercentual: 0.3, comissaoVendedor: 0.25, overheadPercentual: 0 };
    const resultado = validarTaxas(invalido);
    expect(resultado.valido).toBe(false);
    expect(resultado.mensagem).toBeDefined();
  });
});

describe("calcularCustoHoraMaquina", () => {
  it("calcula depreciação + manutenção ratado pelas horas produtivas", () => {
    // R$ 24.000 (2.400.000 centavos) em 24 meses = 100.000 centavos/mês de depreciação
    // + 20.000 centavos/mês de manutenção = 120.000 centavos/mês / 160h = 750 centavos/h
    const custoHora = calcularCustoHoraMaquina({
      valorAquisicaoCentavos: 2_400_000,
      vidaUtilMeses: 24,
      custoManutencaoMensalCentavos: 20_000,
      horasProdutivasMes: 160,
    });
    expect(custoHora).toBe(750);
  });

  it("retorna 0 se não houver valor de aquisição nem vida útil", () => {
    const custoHora = calcularCustoHoraMaquina({
      valorAquisicaoCentavos: null,
      vidaUtilMeses: null,
      custoManutencaoMensalCentavos: 0,
      horasProdutivasMes: 160,
    });
    expect(custoHora).toBe(0);
  });
});

describe("calcularItem", () => {
  it("calcula custo de materiais com perda e preço final com margem/imposto/comissão", () => {
    // Banner: 1 insumo (lona, 1000 centavos/m², 10% de perda), 5m² de área.
    const input: CalcularItemInput = {
      composicaoInsumos: [
        { quantidadePorUnidadeBase: 1, insumo: { custoUnitarioCentavos: 1000, percentualPerda: 0.1 } },
      ],
      composicaoServicos: [],
      quantidadeUnidadeBase: 5,
      config: configPadrao,
    };
    const resultado = calcularItem(input);

    // custoMateriais = 5m² * 1.1 * 1000 = 5500 centavos
    expect(resultado.custoMateriaisCentavos).toBe(5500);
    expect(resultado.custoMaoDeObraCentavos).toBe(0);
    expect(resultado.custoMaquinaCentavos).toBe(0);
    expect(resultado.custoDiretoCentavos).toBe(5500);

    // custoTotal = 5500 * 1.1 (overhead) = 6050
    expect(resultado.custoTotalCentavos).toBe(6050);

    // taxa total = 0.3 + 0.08 + 0.05 = 0.43 -> preco = 6050 / 0.57
    const precoEsperado = Math.round(6050 / 0.57);
    expect(resultado.precoTotalCentavos).toBe(precoEsperado);

    expect(resultado.overheadCentavos).toBe(550); // 6050 - 5500
    // custo total + lucro + imposto + comissão deve fechar exatamente no preço final
    const soma =
      resultado.custoTotalCentavos + resultado.lucroCentavos + resultado.impostoCentavos + resultado.comissaoCentavos;
    expect(soma).toBe(resultado.precoTotalCentavos);
    expect(resultado.lucroCentavos).toBe(Math.round(precoEsperado * 0.3));
    expect(resultado.impostoCentavos).toBe(Math.round(precoEsperado * 0.08));
  });

  it("inclui mão de obra e custo de máquina proporcionalmente ao tempo", () => {
    const input: CalcularItemInput = {
      composicaoInsumos: [],
      composicaoServicos: [
        {
          // 2 minutos por m² de impressão
          quantidadePorUnidadeBase: 2,
          servico: {
            custoMaoDeObraHoraCentavos: 3000,
            unidadeReferencia: "POR_M2",
            maquina: { custoHoraCalculadoCentavos: 1200 },
          },
        },
      ],
      quantidadeUnidadeBase: 10, // 10 m²
      config: { margemLucro: 0, impostoPercentual: 0, comissaoVendedor: 0, overheadPercentual: 0 },
    };
    const resultado = calcularItem(input);

    // tempo total = 20 minutos = 1/3 hora
    // mão de obra = 3000 * (20/60) = 1000
    // máquina = 1200 * (20/60) = 400
    expect(resultado.custoMaoDeObraCentavos).toBe(1000);
    expect(resultado.custoMaquinaCentavos).toBe(400);
    expect(resultado.custoDiretoCentavos).toBe(1400);
    // sem overhead nem taxas, preço = custo total
    expect(resultado.precoTotalCentavos).toBe(1400);
  });

  it("trata serviço FIXO como tempo total fixo, não escalado pela quantidade", () => {
    const input: CalcularItemInput = {
      composicaoInsumos: [],
      composicaoServicos: [
        {
          quantidadePorUnidadeBase: 30, // 30 minutos fixos (ex.: instalação)
          servico: { custoMaoDeObraHoraCentavos: 6000, unidadeReferencia: "FIXO", maquina: null },
        },
      ],
      quantidadeUnidadeBase: 50, // não deve multiplicar pelos 50m²
      config: { margemLucro: 0, impostoPercentual: 0, comissaoVendedor: 0, overheadPercentual: 0 },
    };
    const resultado = calcularItem(input);
    // 30 minutos = 0.5h * 6000 = 3000
    expect(resultado.custoMaoDeObraCentavos).toBe(3000);
  });
});

describe("decomporItemPersistido", () => {
  it("reproduz o mesmo detalhamento de calcularItem a partir dos totais já gravados", () => {
    const input: CalcularItemInput = {
      composicaoInsumos: [
        { quantidadePorUnidadeBase: 1, insumo: { custoUnitarioCentavos: 1000, percentualPerda: 0.1 } },
      ],
      composicaoServicos: [],
      quantidadeUnidadeBase: 5,
      config: { margemLucro: 0.3, impostoPercentual: 0.08, comissaoVendedor: 0.05, overheadPercentual: 0.1 },
    };
    const original = calcularItem(input);

    const decomposto = decomporItemPersistido(
      {
        custoMateriaisCentavos: original.custoMateriaisCentavos,
        custoMaoDeObraCentavos: original.custoMaoDeObraCentavos,
        custoMaquinaCentavos: original.custoMaquinaCentavos,
        custoTotalCentavos: original.custoTotalCentavos,
        precoTotalCentavos: original.precoTotalCentavos,
      },
      { margemLucro: 0.3, impostoPercentual: 0.08 },
    );

    expect(decomposto.overheadCentavos).toBe(original.overheadCentavos);
    expect(decomposto.lucroCentavos).toBe(original.lucroCentavos);
    expect(decomposto.impostoCentavos).toBe(original.impostoCentavos);
    expect(decomposto.comissaoCentavos).toBe(original.comissaoCentavos);
  });
});
