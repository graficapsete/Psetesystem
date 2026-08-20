import { z } from "zod";

export const REGIMES_TRIBUTARIOS = ["MEI", "SIMPLES_NACIONAL", "LUCRO_PRESUMIDO", "LUCRO_REAL"] as const;

export const empresaSchema = z.object({
  razaoSocial: z.string().min(1, "Razão social obrigatória"),
  nomeFantasia: z.string().min(1, "Nome fantasia obrigatório"),
  cnpj: z.string().min(14, "CNPJ inválido").max(18),
  email: z.string().email("E-mail inválido").optional().or(z.literal("")),
  telefone: z.string().optional().or(z.literal("")),
  endereco: z.string().optional().or(z.literal("")),
  regimeTributario: z.enum(REGIMES_TRIBUTARIOS).optional().or(z.literal("")),
  inscricaoEstadual: z.string().optional().or(z.literal("")),
  inscricaoMunicipal: z.string().optional().or(z.literal("")),
});

export type EmpresaInput = z.infer<typeof empresaSchema>;
