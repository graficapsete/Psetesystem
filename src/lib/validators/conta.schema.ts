import { z } from "zod";

export const alterarSenhaSchema = z
  .object({
    senhaAtual: z.string().min(1, "Informe a senha atual"),
    novaSenha: z.string().min(6, "A nova senha deve ter pelo menos 6 caracteres"),
    confirmarSenha: z.string(),
  })
  .refine((d) => d.novaSenha === d.confirmarSenha, {
    message: "As senhas não coincidem",
    path: ["confirmarSenha"],
  });
export type AlterarSenhaInput = z.infer<typeof alterarSenhaSchema>;

export const resetarSenhaSchema = z
  .object({
    novaSenha: z.string().min(6, "A nova senha deve ter pelo menos 6 caracteres"),
    confirmarSenha: z.string(),
  })
  .refine((d) => d.novaSenha === d.confirmarSenha, {
    message: "As senhas não coincidem",
    path: ["confirmarSenha"],
  });
export type ResetarSenhaInput = z.infer<typeof resetarSenhaSchema>;
