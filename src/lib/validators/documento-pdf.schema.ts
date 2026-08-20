import { z } from "zod";

export const TIPOS_DOCUMENTO_PDF = ["ORCAMENTO", "ORDEM_PRODUCAO"] as const;
export const TAMANHOS_TEXTO = ["PEQUENO", "MEDIO", "GRANDE"] as const;

export const configuracaoDocumentoSchema = z.object({
  template: z.string().min(1),
  blocosVisiveis: z.record(z.string(), z.boolean()),
  ordemExtras: z.array(z.string()),
  tamanhoTexto: z.enum(TAMANHOS_TEXTO),
  textoCabecalho: z.string().optional().or(z.literal("")),
  textoRodape: z.string().optional().or(z.literal("")),
  mostrarValoresPadrao: z.boolean(),
});
export type ConfiguracaoDocumentoInput = z.infer<typeof configuracaoDocumentoSchema>;
