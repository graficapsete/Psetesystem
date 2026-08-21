import { z } from "zod";

export const leadSchema = z.object({
  nome: z.string().min(1, "Nome obrigatório"),
  telefone: z.string().optional().or(z.literal("")),
  email: z.string().email("E-mail inválido").optional().or(z.literal("")),
  origem: z.enum(["INDICACAO", "SITE", "WHATSAPP", "TELEFONE", "INSTAGRAM", "OUTRO"]),
  criarOportunidade: z.boolean(),
  titulo: z.string().optional().or(z.literal("")),
  valorEstimadoCentavos: z.coerce.number().int().min(0).optional(),
});
export type LeadInput = z.infer<typeof leadSchema>;

export const atividadeSchema = z.object({
  tipo: z.enum(["LIGACAO", "REUNIAO", "TAREFA", "EMAIL"]),
  descricao: z.string().min(1, "Descrição obrigatória"),
  dataPrevista: z.string().optional().or(z.literal("")),
});
export type AtividadeInput = z.infer<typeof atividadeSchema>;

export const leadUpdateSchema = z.object({
  nome: z.string().min(1, "Nome obrigatório"),
  telefone: z.string().optional().or(z.literal("")),
  email: z.string().email("E-mail inválido").optional().or(z.literal("")),
  origem: z.enum(["INDICACAO", "SITE", "WHATSAPP", "TELEFONE", "INSTAGRAM", "OUTRO"]),
});
export type LeadUpdateInput = z.infer<typeof leadUpdateSchema>;

export const oportunidadeUpdateSchema = z.object({
  titulo: z.string().min(1, "Título obrigatório"),
  valorEstimadoCentavos: z.coerce.number().int().min(0).optional(),
  vendedorId: z.string().optional().or(z.literal("")),
});
export type OportunidadeUpdateInput = z.infer<typeof oportunidadeUpdateSchema>;

export const marcarPerdidaSchema = z.object({
  motivoPerda: z.string().min(1, "Descreva o motivo da perda"),
});
export type MarcarPerdidaInput = z.infer<typeof marcarPerdidaSchema>;
