import { z } from "zod";

export const orcamentoItemSchema = z
  .object({
    produtoTemplateId: z.string().optional().or(z.literal("")),
    descricao: z.string().min(1, "Descrição obrigatória"),
    quantidade: z.coerce.number().min(0.001, "Quantidade deve ser maior que zero"),
    largura: z.coerce.number().min(0).optional(),
    altura: z.coerce.number().min(0).optional(),
    // Item de "venda direta" (avulso, sem template): custo/preço informados manualmente.
    custoManualCentavos: z.coerce.number().int().min(0).optional(),
    precoManualCentavos: z.coerce.number().int().min(0).optional(),
  })
  .refine((d) => !!d.produtoTemplateId || d.precoManualCentavos != null, {
    message: "Selecione um produto ou informe o preço da venda direta",
    path: ["produtoTemplateId"],
  });
export type OrcamentoItemInput = z.infer<typeof orcamentoItemSchema>;

export const orcamentoComissionadoSchema = z
  .object({
    funcionarioId: z.string().optional().or(z.literal("")),
    nomeExterno: z.string().optional().or(z.literal("")),
    tipo: z.enum(["INTERNA", "EXTERNA"]),
    percentual: z.coerce.number().min(0).max(1),
  })
  .refine((d) => (d.tipo === "INTERNA" ? !!d.funcionarioId : !!d.nomeExterno?.trim()), {
    message: "Selecione um funcionário (interna) ou informe o nome (externa)",
    path: ["funcionarioId"],
  });
export type OrcamentoComissionadoInput = z.infer<typeof orcamentoComissionadoSchema>;

export const orcamentoCustoAdicionalSchema = z
  .object({
    tipo: z.enum(["DIVERSO", "HORA_HOMEM"]),
    descricao: z.string().min(1, "Descrição obrigatória"),
    horas: z.coerce.number().min(0).optional(),
    valorHoraCentavos: z.coerce.number().int().min(0).optional(),
    valorCentavos: z.coerce.number().int().min(0),
    // Se true, o valor é somado ao preço dos itens em vez de aparecer como linha própria no orçamento/PDF.
    diluirNosItens: z.boolean(),
  })
  .refine((d) => d.tipo !== "HORA_HOMEM" || (d.horas != null && d.valorHoraCentavos != null), {
    message: "Informe horas e valor da hora",
    path: ["horas"],
  });
export type OrcamentoCustoAdicionalInput = z.infer<typeof orcamentoCustoAdicionalSchema>;

export const orcamentoSchema = z
  .object({
    clienteId: z.string().min(1, "Selecione um cliente"),
    vendedorId: z.string().min(1, "Selecione um vendedor"),
    atendenteId: z.string().optional().or(z.literal("")),
    /** Conversa de WhatsApp que originou o orçamento, quando ele nasceu do atendimento. */
    conversaId: z.string().optional().or(z.literal("")),
    enderecoEntregaId: z.string().optional().or(z.literal("")),
    validadeDias: z.coerce.number().int().min(1),
    observacoes: z.string().optional().or(z.literal("")),
    observacoesProducao: z.string().optional().or(z.literal("")),
    observacoesFinanceiro: z.string().optional().or(z.literal("")),
    trabalho: z.string().optional().or(z.literal("")),
    logistica: z.string().optional().or(z.literal("")),
    campanha: z.string().optional().or(z.literal("")),
    formaPagamentoId: z.string().optional().or(z.literal("")),
    formaPagamento: z.string().optional().or(z.literal("")),
    condicoesPagamento: z.string().optional().or(z.literal("")),
    tipoFaturamento: z.string().optional().or(z.literal("")),
    margemLucro: z.coerce.number().min(0).max(0.95),
    impostoPercentual: z.coerce.number().min(0).max(0.95),
    comissaoPercentual: z.coerce.number().min(0).max(0.95),
    overheadPercentual: z.coerce.number().min(0).max(2),
    tarifaFinanceiraPercentual: z.coerce.number().min(0).max(1),
    descontoCentavos: z.coerce.number().int().min(0),
    itens: z.array(orcamentoItemSchema).min(1, "Adicione ao menos um item"),
    comissionados: z.array(orcamentoComissionadoSchema),
    custosAdicionais: z.array(orcamentoCustoAdicionalSchema),
  })
  .refine((d) => d.margemLucro + d.impostoPercentual + d.comissaoPercentual < 1, {
    message: "A soma de margem + imposto + comissão deve ser menor que 100%",
    path: ["margemLucro"],
  });
export type OrcamentoInput = z.infer<typeof orcamentoSchema>;

export const CLASSIFICACOES_ORCAMENTO = [
  "SEM_CLASSIFICACAO",
  "APENAS_COTACAO",
  "FRIO",
  "MORNO",
  "QUENTE",
  "PREVISAO_FECHAMENTO_RAPIDO",
] as const;

export const classificacaoOrcamentoSchema = z.object({
  classificacao: z.enum(CLASSIFICACOES_ORCAMENTO),
});
export type ClassificacaoOrcamentoInput = z.infer<typeof classificacaoOrcamentoSchema>;

export const TIPOS_EVENTO_ORCAMENTO = ["LIGACAO", "REUNIAO", "EMAIL", "WHATSAPP", "NOTA"] as const;

export const orcamentoEventoSchema = z.object({
  tipo: z.enum(TIPOS_EVENTO_ORCAMENTO),
  descricao: z.string().min(1, "Descreva o evento"),
});
export type OrcamentoEventoInput = z.infer<typeof orcamentoEventoSchema>;
