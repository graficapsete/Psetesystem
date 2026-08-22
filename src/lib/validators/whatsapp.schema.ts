import { z } from "zod";

export const configuracaoWhatsAppSchema = z.object({
  evolutionApiUrl: z.string().url("Informe uma URL válida").optional().or(z.literal("")),
  evolutionApiKey: z.string().optional().or(z.literal("")),
  instanceName: z.string().optional().or(z.literal("")),
  chatbotAtivo: z.boolean().optional(),
  horarioAtendimentoInicio: z.string().optional().or(z.literal("")),
  horarioAtendimentoFim: z.string().optional().or(z.literal("")),
  mensagemForaHorario: z.string().optional().or(z.literal("")),
  mensagemBoasVindas: z.string().optional().or(z.literal("")),
  automacaoOrcamentoEnviadoAtiva: z.boolean().optional(),
  automacaoOrcamentoEnviadoTexto: z.string().optional().or(z.literal("")),
  automacaoOrcamentoAprovadoAtiva: z.boolean().optional(),
  automacaoOrcamentoAprovadoTexto: z.string().optional().or(z.literal("")),
  automacaoOpConcluidaAtiva: z.boolean().optional(),
  automacaoOpConcluidaTexto: z.string().optional().or(z.literal("")),
});
export type ConfiguracaoWhatsAppInput = z.infer<typeof configuracaoWhatsAppSchema>;

export const regraChatbotSchema = z.object({
  palavraChave: z.string(),
  resposta: z.string().min(1, "Informe a resposta"),
  ordem: z.coerce.number().int().min(0).optional(),
});
export type RegraChatbotInput = z.infer<typeof regraChatbotSchema>;

export const enviarMensagemSchema = z.object({
  texto: z.string().min(1, "Digite uma mensagem"),
  interna: z.boolean().optional(),
});
export type EnviarMensagemInput = z.infer<typeof enviarMensagemSchema>;

export const iniciarConversaSchema = z.object({
  telefone: z.string().min(8, "Telefone inválido"),
  clienteId: z.string().optional().or(z.literal("")),
  leadId: z.string().optional().or(z.literal("")),
  textoInicial: z.string().optional().or(z.literal("")),
});
export type IniciarConversaInput = z.infer<typeof iniciarConversaSchema>;

export const transferirConversaSchema = z.object({
  funcionarioId: z.string().nullable(),
});
export type TransferirConversaInput = z.infer<typeof transferirConversaSchema>;
