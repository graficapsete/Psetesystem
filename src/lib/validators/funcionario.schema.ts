import { z } from "zod";

export const funcionarioSchema = z
  .object({
    nome: z.string().min(1, "Nome obrigatório"),
    cargo: z.string().optional().or(z.literal("")),
    telefone: z.string().optional().or(z.literal("")),
    email: z.string().email("E-mail inválido").optional().or(z.literal("")),
    percentualComissao: z.coerce.number().min(0).max(100).optional(),
    criarAcesso: z.boolean(),
    papel: z.enum(["ADMIN", "VENDEDOR", "PRODUCAO", "FINANCEIRO"]).optional(),
    senha: z.string().min(6, "Senha deve ter ao menos 6 caracteres").optional().or(z.literal("")),
  })
  .refine((data) => !data.criarAcesso || (data.email && data.email.length > 0), {
    message: "E-mail obrigatório para criar acesso ao sistema",
    path: ["email"],
  })
  .refine((data) => !data.criarAcesso || (data.senha && data.senha.length >= 6), {
    message: "Senha obrigatória (mín. 6 caracteres) para criar acesso ao sistema",
    path: ["senha"],
  })
  .refine((data) => !data.criarAcesso || !!data.papel, {
    message: "Papel obrigatório para criar acesso ao sistema",
    path: ["papel"],
  });

export type FuncionarioInput = z.infer<typeof funcionarioSchema>;
