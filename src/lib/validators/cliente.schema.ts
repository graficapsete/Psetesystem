import { z } from "zod";

export const clienteSchema = z.object({
  tipoPessoa: z.enum(["FISICA", "JURIDICA"]),
  nome: z.string().min(1, "Nome obrigatório"),
  documento: z.string().min(11, "Documento inválido"),
  email: z.string().email("E-mail inválido").optional().or(z.literal("")),
  telefone: z.string().optional().or(z.literal("")),
  celular: z.string().optional().or(z.literal("")),
  classificacao: z.coerce.number().int().min(1).max(5).optional(),
  origem: z.string().optional().or(z.literal("")),
  observacoes: z.string().optional().or(z.literal("")),
});

export type ClienteInput = z.infer<typeof clienteSchema>;

export const clienteContatoSchema = z.object({
  nome: z.string().min(1, "Nome obrigatório"),
  cargo: z.string().optional().or(z.literal("")),
  telefone: z.string().optional().or(z.literal("")),
  email: z.string().email("E-mail inválido").optional().or(z.literal("")),
  principal: z.boolean(),
});

export type ClienteContatoInput = z.infer<typeof clienteContatoSchema>;

export const clienteEnderecoSchema = z.object({
  tipo: z.enum(["COBRANCA", "ENTREGA", "OUTRO"]),
  logradouro: z.string().min(1, "Logradouro obrigatório"),
  numero: z.string().optional().or(z.literal("")),
  complemento: z.string().optional().or(z.literal("")),
  bairro: z.string().optional().or(z.literal("")),
  cidade: z.string().min(1, "Cidade obrigatória"),
  uf: z.string().length(2, "UF deve ter 2 letras"),
  cep: z.string().optional().or(z.literal("")),
});

export type ClienteEnderecoInput = z.infer<typeof clienteEnderecoSchema>;
