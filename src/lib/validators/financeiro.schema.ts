import { z } from "zod";

export const formaPagamentoSchema = z.object({
  nome: z.string().min(1, "Nome obrigatório"),
  numeroParcelasPadrao: z.coerce.number().int().min(1).max(60),
  intervaloDiasParcelas: z.coerce.number().int().min(1).max(365),
  prazoPrimeiroVencimentoDias: z.coerce.number().int().min(0).max(365),
  tarifaFinanceiraPercentual: z.coerce.number().min(0).max(1),
});
export type FormaPagamentoInput = z.infer<typeof formaPagamentoSchema>;

export const fornecedorSchema = z.object({
  nome: z.string().min(1, "Nome obrigatório"),
  documento: z.string().optional().or(z.literal("")),
  telefone: z.string().optional().or(z.literal("")),
  email: z.string().email("E-mail inválido").optional().or(z.literal("")),
});
export type FornecedorInput = z.infer<typeof fornecedorSchema>;

export const contaPagarSchema = z.object({
  fornecedorId: z.string().optional().or(z.literal("")),
  descricao: z.string().min(1, "Descrição obrigatória"),
  categoria: z.string().optional().or(z.literal("")),
  valorCentavos: z.coerce.number().int().min(1),
  dataVencimento: z.string().min(1, "Data de vencimento obrigatória"),
  recorrente: z.boolean(),
});
export type ContaPagarInput = z.infer<typeof contaPagarSchema>;

export const contaReceberSchema = z.object({
  clienteId: z.string().min(1, "Selecione um cliente"),
  descricao: z.string().min(1, "Descrição obrigatória"),
  valorCentavos: z.coerce.number().int().min(1),
  dataVencimento: z.string().min(1, "Data de vencimento obrigatória"),
});
export type ContaReceberInput = z.infer<typeof contaReceberSchema>;
