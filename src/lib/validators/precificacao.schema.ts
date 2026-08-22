import { z } from "zod";

export const insumoSchema = z.object({
  nome: z.string().min(1, "Nome obrigatório"),
  unidadeMedida: z.enum(["M2", "ML", "UNIDADE", "KG", "L"]),
  custoUnitarioCentavos: z.coerce.number().int().min(0),
  percentualPerda: z.coerce.number().min(0).max(1),
  estoqueAtual: z.coerce.number().min(0).optional(),
  estoqueMinimo: z.coerce.number().min(0).optional(),
  larguraBobinaMetros: z.coerce.number().min(0).optional(),
});
export type InsumoInput = z.infer<typeof insumoSchema>;

export const maquinaSchema = z.object({
  nome: z.string().min(1, "Nome obrigatório"),
  valorAquisicaoCentavos: z.coerce.number().int().min(0).optional(),
  vidaUtilMeses: z.coerce.number().int().min(1).optional(),
  custoManutencaoMensalCentavos: z.coerce.number().int().min(0),
  horasProdutivasMes: z.coerce.number().min(1),
  custoTintaPorM2Centavos: z.coerce.number().int().min(0).optional(),
});
export type MaquinaInput = z.infer<typeof maquinaSchema>;

export const custoFixoSchema = z.object({
  descricao: z.string().min(1, "Descrição obrigatória"),
  categoria: z.enum(["ALUGUEL", "ENERGIA", "SALARIOS_ADMIN", "OUTRO"]),
  valorMensalCentavos: z.coerce.number().int().min(0),
});
export type CustoFixoInput = z.infer<typeof custoFixoSchema>;

export const servicoSchema = z.object({
  nome: z.string().min(1, "Nome obrigatório"),
  maquinaId: z.string().optional().or(z.literal("")),
  tempoPadraoMinutos: z.coerce.number().min(0),
  unidadeReferencia: z.enum(["POR_M2", "POR_UNIDADE", "POR_METRO_LINEAR", "FIXO"]),
  custoMaoDeObraHoraCentavos: z.coerce.number().int().min(0),
});
export type ServicoInput = z.infer<typeof servicoSchema>;

export const produtoTemplateSchema = z.object({
  nome: z.string().min(1, "Nome obrigatório"),
  categoria: z.string().optional().or(z.literal("")),
  unidadeBase: z.enum(["M2", "UNIDADE", "ML"]),
  descricao: z.string().optional().or(z.literal("")),
  precoVendaManualCentavos: z.coerce.number().int().min(0).optional(),
  precoMercadoReferenciaCentavos: z.coerce.number().int().min(0).optional(),
});
export type ProdutoTemplateInput = z.infer<typeof produtoTemplateSchema>;

export const composicaoInsumoSchema = z.object({
  insumoId: z.string().min(1, "Selecione um insumo"),
  quantidadePorUnidadeBase: z.coerce.number().min(0),
});
export type ComposicaoInsumoInput = z.infer<typeof composicaoInsumoSchema>;

export const composicaoServicoSchema = z.object({
  servicoId: z.string().min(1, "Selecione um serviço"),
  quantidadePorUnidadeBase: z.coerce.number().min(0),
});
export type ComposicaoServicoInput = z.infer<typeof composicaoServicoSchema>;

export const faixaPrecoTemplateSchema = z
  .object({
    quantidadeMinima: z.coerce.number().min(0),
    quantidadeMaxima: z.coerce.number().min(0).optional(),
    precoVendaCentavos: z.coerce.number().int().min(0),
  })
  .refine((d) => d.quantidadeMaxima == null || d.quantidadeMaxima > d.quantidadeMinima, {
    message: "A quantidade máxima deve ser maior que a mínima",
    path: ["quantidadeMaxima"],
  });
export type FaixaPrecoTemplateInput = z.infer<typeof faixaPrecoTemplateSchema>;

export const configuracaoPrecificacaoSchema = z
  .object({
    margemLucroPadrao: z.coerce.number().min(0).max(0.95),
    impostoPercentualPadrao: z.coerce.number().min(0).max(0.95),
    comissaoVendedorPadrao: z.coerce.number().min(0).max(0.95),
    overheadPercentual: z.coerce.number().min(0).max(2),
    tarifaFinanceiraPercentual: z.coerce.number().min(0).max(1),
    limiteDescontoAprovacaoPercentual: z.coerce.number().min(0).max(1),
  })
  .refine((d) => d.margemLucroPadrao + d.impostoPercentualPadrao + d.comissaoVendedorPadrao < 1, {
    message: "A soma de margem + imposto + comissão deve ser menor que 100%",
    path: ["margemLucroPadrao"],
  });
export type ConfiguracaoPrecificacaoInput = z.infer<typeof configuracaoPrecificacaoSchema>;
