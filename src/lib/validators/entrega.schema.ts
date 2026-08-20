import { z } from "zod";

export const STATUS_ENTREGA = ["AGUARDANDO", "SAIU_PARA_ENTREGA", "ENTREGUE"] as const;

export const entregaSchema = z.object({
  ordemProducaoId: z.string().min(1, "Selecione uma ordem de produção"),
  responsavel: z.string().optional().or(z.literal("")),
  endereco: z.string().optional().or(z.literal("")),
  dataPrevista: z.string().optional().or(z.literal("")),
  observacoes: z.string().optional().or(z.literal("")),
});
export type EntregaInput = z.infer<typeof entregaSchema>;

export const statusEntregaSchema = z.object({
  status: z.enum(STATUS_ENTREGA),
});
export type StatusEntregaInput = z.infer<typeof statusEntregaSchema>;
