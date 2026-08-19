import { z } from "zod";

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
