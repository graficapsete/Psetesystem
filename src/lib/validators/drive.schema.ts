import { z } from "zod";

// Não existe campo de credencial aqui de propósito: o refresh token do Drive chega pelo
// redirect do OAuth, nunca por formulário.
export const configuracaoDriveSchema = z.object({
  pastaRaizNome: z.string().min(1, "Informe o nome da pasta").max(80, "Nome muito longo"),
  ativo: z.boolean(),
});

export type ConfiguracaoDriveInput = z.infer<typeof configuracaoDriveSchema>;
