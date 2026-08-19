import { z } from "zod";

export const orcamentoItemSchema = z.object({
  produtoTemplateId: z.string().min(1, "Selecione um produto"),
  descricao: z.string().min(1, "Descrição obrigatória"),
  quantidade: z.coerce.number().min(0.001, "Quantidade deve ser maior que zero"),
  largura: z.coerce.number().min(0).optional(),
  altura: z.coerce.number().min(0).optional(),
});
export type OrcamentoItemInput = z.infer<typeof orcamentoItemSchema>;

export const orcamentoSchema = z
  .object({
    clienteId: z.string().min(1, "Selecione um cliente"),
    vendedorId: z.string().min(1, "Selecione um vendedor"),
    validadeDias: z.coerce.number().int().min(1),
    observacoes: z.string().optional().or(z.literal("")),
    margemLucro: z.coerce.number().min(0).max(0.95),
    impostoPercentual: z.coerce.number().min(0).max(0.95),
    comissaoPercentual: z.coerce.number().min(0).max(0.95),
    overheadPercentual: z.coerce.number().min(0).max(2),
    descontoCentavos: z.coerce.number().int().min(0),
    itens: z.array(orcamentoItemSchema).min(1, "Adicione ao menos um item"),
  })
  .refine((d) => d.margemLucro + d.impostoPercentual + d.comissaoPercentual < 1, {
    message: "A soma de margem + imposto + comissão deve ser menor que 100%",
    path: ["margemLucro"],
  });
export type OrcamentoInput = z.infer<typeof orcamentoSchema>;
