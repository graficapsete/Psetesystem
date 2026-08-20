import { z } from "zod";

export const TIPOS_NOTA_FISCAL = ["NFE", "NFSE"] as const;

export const notaFiscalSchema = z.object({
  tipo: z.enum(TIPOS_NOTA_FISCAL),
  numero: z.string().min(1, "Número obrigatório"),
  serie: z.string().optional().or(z.literal("")),
  chaveAcesso: z.string().optional().or(z.literal("")),
  valorCentavos: z.coerce.number().int().min(0),
  dataEmissao: z.string().min(1, "Data obrigatória"),
  observacoes: z.string().optional().or(z.literal("")),
  orcamentoId: z.string().optional().or(z.literal("")),
  contaReceberId: z.string().optional().or(z.literal("")),
});
export type NotaFiscalInput = z.infer<typeof notaFiscalSchema>;
