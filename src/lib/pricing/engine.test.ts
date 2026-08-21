import { describe, expect, it } from "vitest";
import {
  calcularItem,
  calcularCustoHoraMaquina,
  validarTaxas,
  calcularAreaM2,
  calcularItemVendaDireta,
  decomporItemPersistido,
  categorizarCustos,
  calcularContribuicaoCustoFixo,
  diluirCustoNosItens,
  encontrarFaixaPreco,
} from "./engine";
import type { CalcularItemInput, CategorizacaoCustosInput } from "./types";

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

describe("diluirCustoNosItens", () => {
  it("distribui proporcionalmente ao preço de cada item e soma exatamente o custo diluído", () => {
    const itens = [
      { precoTotalCentavos: 6000, quantidade: 1 },
      { precoTotalCentavos: 4000, quantidade: 2 },
    ];
    const resultado = diluirCustoNosItens(itens, 1000);
    expect(resultado[0].precoTotalCentavos).toBe(6600);
    expect(resultado[1].precoTotalCentavos).toBe(4400);
    expect(resultado[1].precoUnitarioCentavos).toBe(2200);
    const somaAcrescimo = resultado.reduce((s, r, i) => s + (r.precoTotalCentavos - itens[i].precoTotalCentavos), 0);
    expect(somaAcrescimo).toBe(1000);
  });

  it("com um único item, absorve o custo inteiro nele", () => {
    const itens = [{ precoTotalCentavos: 5000, quantidade: 1 }];
    const resultado = diluirCustoNosItens(itens, 777);
    expect(resultado[0].precoTotalCentavos).toBe(5777);
  });

  it("com subtotal zero, divide igualmente entre os itens", () => {
    const itens = [
      { precoTotalCentavos: 0, quantidade: 1 },
      { precoTotalCentavos: 0, quantidade: 1 },
    ];
    const resultado = diluirCustoNosItens(itens, 100);
    expect(resultado[0].precoTotalCentavos + resultado[1].precoTotalCentavos).toBe(100);
  });

  it("sem custo a diluir, mantém os preços originais e calcula o preço unitário", () => {
    const itens = [{ precoTotalCentavos: 3000, quantidade: 3 }];
    const resultado = diluirCustoNosItens(itens, 0);
    expect(resultado[0].precoTotalCentavos).toBe(3000);
    expect(resultado[0].precoUnitarioCentavos).toBe(1000);
  });
});

describe("calcularItemVendaDireta", () => {
  it("multiplica custo e preço unitário pela quantidade, sem overhead", () => {
    const resultado = calcularItemVendaDireta(1000, 2000, 3, { margemLucro: 0.3, impostoPercentual: 0.08 });
    expect(resultado.custoTotalCentavos).toBe(3000);
    expect(resultado.precoTotalCentavos).toBe(6000);
    expect(resultado.overheadCentavos).toBe(0);
    expect(resultado.custoMaoDeObraCentavos).toBe(0);
    expect(resultado.custoMaquinaCentavos).toBe(0);
    expect(resultado.custoMateriaisCentavos).toBe(3000);
  });

  it("fecha lucro + imposto + comissão + custo no preço total", () => {
    const resultado = calcularItemVendaDireta(1500, 2500, 2, { margemLucro: 0.3, impostoPercentual: 0.08 });
    const soma =
      resultado.custoTotalCentavos + resultado.lucroCentavos + resultado.impostoCentavos + resultado.comissaoCentavos;
    expect(soma).toBe(resultado.precoTotalCentavos);
  });

  it("aceita custo zero (repasse sem markup de custo)", () => {
    const resultado = calcularItemVendaDireta(0, 1000, 1, { margemLucro: 0.3, impostoPercentual: 0.08 });
    expect(resultado.custoTotalCentavos).toBe(0);
    expect(resultado.precoTotalCentavos).toBe(1000);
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

describe("encontrarFaixaPreco", () => {
  const faixas = [
    { quantidadeMinima: 0, quantidadeMaxima: 5, precoVendaCentavos: 5000 },
    { quantidadeMinima: 5.01, quantidadeMaxima: 10, precoVendaCentavos: 4500 },
    { quantidadeMinima: 10.01, quantidadeMaxima: null, precoVendaCentavos: 4000 },
  ];

  it("encontra a faixa que cobre a quantidade", () => {
    expect(encontrarFaixaPreco(faixas, 3)?.precoVendaCentavos).toBe(5000);
    expect(encontrarFaixaPreco(faixas, 7)?.precoVendaCentavos).toBe(4500);
  });

  it("cobre a última faixa sem limite superior", () => {
    expect(encontrarFaixaPreco(faixas, 500)?.precoVendaCentavos).toBe(4000);
  });

  it("retorna null quando nenhuma faixa cobre a quantidade (buraco entre faixas)", () => {
    expect(encontrarFaixaPreco(faixas, 5.005)).toBeNull();
  });

  it("retorna null quando não há faixas cadastradas", () => {
    expect(encontrarFaixaPreco([], 3)).toBeNull();
  });
});

describe("calcularItem", () => {
  it("usa o preço por unidade base da faixa quando informado, com lucro residual", () => {
    const input: CalcularItemInput = {
      composicaoInsumos: [
        { quantidadePorUnidadeBase: 1, insumo: { custoUnitarioCentavos: 1000, percentualPerda: 0.1 } },
      ],
      composicaoServicos: [],
      quantidadeUnidadeBase: 5,
      config: configPadrao,
      precoManualPorUnidadeBaseCentavos: 3000,
    };
    const resultado = calcularItem(input);

    expect(resultado.custoTotalCentavos).toBe(6050);
    expect(resultado.precoTotalCentavos).toBe(15000);
    expect(resultado.impostoCentavos).toBe(Math.round(15000 * configPadrao.impostoPercentual));
    expect(resultado.comissaoCentavos).toBe(Math.round(15000 * configPadrao.comissaoVendedor));
    expect(resultado.lucroCentavos).toBe(
      15000 - resultado.custoTotalCentavos - resultado.impostoCentavos - resultado.comissaoCentavos,
    );
  });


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

  it("perda por encaixe: 1 peça por largura de bobina, sobra a largura não usada", () => {
    // Bobina de 1.6m, peça de 0.9m de largura x 2m de altura, 1 peça.
    // Só cabe 1 peça por largura (2×0.9=1.8 > 1.6) — área bruta consumida =
    // 1.6 × 2 = 3.2m² (não 0.9×2=1.8m², que seria o naive sem considerar a bobina).
    const input: CalcularItemInput = {
      composicaoInsumos: [
        {
          quantidadePorUnidadeBase: 1,
          insumo: { custoUnitarioCentavos: 1000, percentualPerda: 0, larguraBobinaMetros: 1.6 },
        },
      ],
      composicaoServicos: [],
      quantidadeUnidadeBase: 1.8, // área nominal da peça (0.9 x 2)
      config: { margemLucro: 0, impostoPercentual: 0, comissaoVendedor: 0, overheadPercentual: 0 },
      dimensoes: { larguraMetros: 0.9, alturaMetros: 2, quantidadePecas: 1 },
    };
    const resultado = calcularItem(input);
    // 3.2m² * 1000 centavos/m² = 3200 (em vez de 1800 sem o encaixe)
    expect(resultado.custoMateriaisCentavos).toBe(3200);
  });

  it("perda por encaixe: várias peças cabem lado a lado, reduz a sobra por peça", () => {
    // Bobina de 1.6m, peças de 0.5m de largura — cabem 3 por largura (3×0.5=1.5 ≤ 1.6).
    // área bruta por peça = 1.6 × altura / 3.
    const input: CalcularItemInput = {
      composicaoInsumos: [
        {
          quantidadePorUnidadeBase: 1,
          insumo: { custoUnitarioCentavos: 1000, percentualPerda: 0, larguraBobinaMetros: 1.6 },
        },
      ],
      composicaoServicos: [],
      quantidadeUnidadeBase: 1, // 0.5 x 2 x 1 = 1m² nominal
      config: { margemLucro: 0, impostoPercentual: 0, comissaoVendedor: 0, overheadPercentual: 0 },
      dimensoes: { larguraMetros: 0.5, alturaMetros: 2, quantidadePecas: 1 },
    };
    const resultado = calcularItem(input);
    // área bruta = (1.6 * 2) / 3 = 1.0667m² -> * 1000 = 1067 centavos (arredondado)
    expect(resultado.custoMateriaisCentavos).toBe(1067);
  });

  it("sem dimensões nem largura de bobina, mantém o comportamento anterior (só %perda)", () => {
    const input: CalcularItemInput = {
      composicaoInsumos: [
        {
          quantidadePorUnidadeBase: 1,
          insumo: { custoUnitarioCentavos: 1000, percentualPerda: 0, larguraBobinaMetros: 1.6 },
        },
      ],
      composicaoServicos: [],
      quantidadeUnidadeBase: 5,
      config: { margemLucro: 0, impostoPercentual: 0, comissaoVendedor: 0, overheadPercentual: 0 },
    };
    const resultado = calcularItem(input);
    expect(resultado.custoMateriaisCentavos).toBe(5000);
  });

  it("custo de tinta por m² soma ao custo de consumíveis quando a máquina informa custoTintaPorM2Centavos", () => {
    const input: CalcularItemInput = {
      composicaoInsumos: [],
      composicaoServicos: [
        {
          quantidadePorUnidadeBase: 2,
          servico: {
            custoMaoDeObraHoraCentavos: 3000,
            unidadeReferencia: "POR_M2",
            maquina: { custoHoraCalculadoCentavos: 1200, custoTintaPorM2Centavos: 800 },
          },
        },
      ],
      quantidadeUnidadeBase: 10,
      config: { margemLucro: 0, impostoPercentual: 0, comissaoVendedor: 0, overheadPercentual: 0 },
      dimensoes: { larguraMetros: 2, alturaMetros: 5, quantidadePecas: 1 }, // 10m²
    };
    const resultado = calcularItem(input);
    // 10m² * 800 centavos/m² = 8000
    expect(resultado.custoConsumiveisCentavos).toBe(8000);
    expect(resultado.custoDiretoCentavos).toBe(
      resultado.custoMaoDeObraCentavos + resultado.custoMaquinaCentavos + 8000,
    );
  });

  it("sem dimensões, não calcula custo de tinta mesmo com a máquina configurada", () => {
    const input: CalcularItemInput = {
      composicaoInsumos: [],
      composicaoServicos: [
        {
          quantidadePorUnidadeBase: 2,
          servico: {
            custoMaoDeObraHoraCentavos: 3000,
            unidadeReferencia: "POR_M2",
            maquina: { custoHoraCalculadoCentavos: 1200, custoTintaPorM2Centavos: 800 },
          },
        },
      ],
      quantidadeUnidadeBase: 10,
      config: { margemLucro: 0, impostoPercentual: 0, comissaoVendedor: 0, overheadPercentual: 0 },
    };
    const resultado = calcularItem(input);
    expect(resultado.custoConsumiveisCentavos).toBe(0);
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

describe("categorizarCustos", () => {
  it("classifica cada categoria e fecha a margem líquida como o resto do total", () => {
    const input: CategorizacaoCustosInput = {
      custoMateriaisCentavos: 3000,
      custoMaoDeObraCentavos: 500,
      custoMaquinaCentavos: 200,
      overheadCentavos: 400,
      impostoCentavos: 300,
      comissoesInternasCentavos: 250,
      comissoesExternasCentavos: 100,
      tarifaFinanceiraCentavos: 50,
      horaHomemCentavos: 150,
      custosDiversosCentavos: 200,
      descontoCentavos: 0,
      totalCentavos: 6000,
    };
    const resultado = categorizarCustos(input);

    expect(resultado.materiaPrimaCentavos).toBe(3000);
    // mão de obra = 500 (itens) + 200 (máquina) + 150 (hora homem) = 850
    expect(resultado.maoDeObraCentavos).toBe(850);
    expect(resultado.custoFixoCentavos).toBe(400);
    expect(resultado.tarifasFinanceirasCentavos).toBe(50);
    expect(resultado.comissoesInternasCentavos).toBe(250);
    expect(resultado.comissoesExternasCentavos).toBe(100);
    expect(resultado.tributosCentavos).toBe(300);
    // terceirizados = custos diversos
    expect(resultado.terceirizadosCentavos).toBe(200);

    // soma de todas as categorias (incluindo margem líquida) deve fechar no total
    const soma =
      resultado.materiaPrimaCentavos +
      resultado.maoDeObraCentavos +
      resultado.custoFixoCentavos +
      resultado.tarifasFinanceirasCentavos +
      resultado.comissoesInternasCentavos +
      resultado.comissoesExternasCentavos +
      resultado.tributosCentavos +
      resultado.terceirizadosCentavos +
      resultado.margemLiquidaCentavos;
    expect(soma).toBe(input.totalCentavos);
  });

  it("margem líquida fica negativa quando os custos somados excedem o total", () => {
    const resultado = categorizarCustos({
      custoMateriaisCentavos: 5000,
      custoMaoDeObraCentavos: 0,
      custoMaquinaCentavos: 0,
      overheadCentavos: 0,
      impostoCentavos: 0,
      comissoesInternasCentavos: 0,
      comissoesExternasCentavos: 0,
      tarifaFinanceiraCentavos: 0,
      horaHomemCentavos: 0,
      custosDiversosCentavos: 0,
      descontoCentavos: 0,
      totalCentavos: 3000,
    });
    expect(resultado.margemLiquidaCentavos).toBe(-2000);
  });
});

describe("calcularContribuicaoCustoFixo", () => {
  it("soma custo fixo + mão de obra + margem líquida e divide pelo custo fixo mensal da empresa", () => {
    const categorizacao = categorizarCustos({
      custoMateriaisCentavos: 3000,
      custoMaoDeObraCentavos: 500,
      custoMaquinaCentavos: 0,
      overheadCentavos: 1000,
      impostoCentavos: 0,
      comissoesInternasCentavos: 0,
      comissoesExternasCentavos: 0,
      tarifaFinanceiraCentavos: 0,
      horaHomemCentavos: 0,
      custosDiversosCentavos: 0,
      descontoCentavos: 0,
      totalCentavos: 6000,
    });
    // margem líquida = 6000 - 3000 - 500 - 1000 = 1500
    // contribuição = custoFixo(1000) + maoDeObra(500) + margem(1500) = 3000
    const resultado = calcularContribuicaoCustoFixo(categorizacao, 10000);
    expect(resultado.contribuicaoCentavos).toBe(3000);
    expect(resultado.percentualDoMensal).toBe(0.3);
  });

  it("retorna 0% quando a empresa não tem custo fixo mensal cadastrado", () => {
    const categorizacao = categorizarCustos({
      custoMateriaisCentavos: 0,
      custoMaoDeObraCentavos: 0,
      custoMaquinaCentavos: 0,
      overheadCentavos: 0,
      impostoCentavos: 0,
      comissoesInternasCentavos: 0,
      comissoesExternasCentavos: 0,
      tarifaFinanceiraCentavos: 0,
      horaHomemCentavos: 0,
      custosDiversosCentavos: 0,
      descontoCentavos: 0,
      totalCentavos: 1000,
    });
    const resultado = calcularContribuicaoCustoFixo(categorizacao, 0);
    expect(resultado.percentualDoMensal).toBe(0);
  });
});
