import { z } from "zod";

export const configuracaoIASchema = z.object({
  openaiApiKey: z.string().optional().or(z.literal("")),
  modelo: z.string().min(1, "Informe o modelo"),
  ativo: z.boolean(),
});
export type ConfiguracaoIAInput = z.infer<typeof configuracaoIASchema>;

// ============ ORÇAMENTOS — sugerir itens ============

export const sugerirItensOrcamentoInputSchema = z.object({
  descricao: z.string().min(3, "Descreva o que o cliente pediu"),
});
export type SugerirItensOrcamentoInput = z.infer<typeof sugerirItensOrcamentoInputSchema>;

// Espelha orcamentoItemSchema, mas só os campos que a IA pode preencher — nunca preço/custo.
export const sugestaoItemOrcamentoSchema = z.object({
  produtoTemplateId: z.string().min(1),
  descricao: z.string().min(1),
  quantidade: z.coerce.number().min(0.001),
  largura: z.coerce.number().min(0).nullable().optional(),
  altura: z.coerce.number().min(0).nullable().optional(),
});
export type SugestaoItemOrcamento = z.infer<typeof sugestaoItemOrcamentoSchema>;

export const sugestaoItensOrcamentoSchema = z.object({
  itens: z.array(sugestaoItemOrcamentoSchema),
});
export type SugestaoItensOrcamento = z.infer<typeof sugestaoItensOrcamentoSchema>;

// ============ INSUMOS — preencher cadastro ============

export const sugerirInsumoInputSchema = z.object({
  descricao: z.string().min(3, "Descreva o material"),
});
export type SugerirInsumoInput = z.infer<typeof sugerirInsumoInputSchema>;

// Espelha insumoSchema, mas sem percentualPerda/estoque — fica com o default do formulário.
export const sugestaoInsumoSchema = z.object({
  nome: z.string().min(1),
  unidadeMedida: z.enum(["M2", "ML", "UNIDADE", "KG", "L"]),
  custoUnitarioCentavos: z.coerce.number().int().min(0),
  larguraBobinaMetros: z.coerce.number().min(0).nullable().optional(),
});
export type SugestaoInsumo = z.infer<typeof sugestaoInsumoSchema>;

export const sugestaoInsumoResponseSchema = z.object({ insumo: sugestaoInsumoSchema });

// ============ FINANCEIRO — resumo de período ============

export const sugerirResumoFinanceiroInputSchema = z.object({
  dataInicio: z.string().optional(),
  dataFim: z.string().optional(),
});
export type SugerirResumoFinanceiroInput = z.infer<typeof sugerirResumoFinanceiroInputSchema>;
