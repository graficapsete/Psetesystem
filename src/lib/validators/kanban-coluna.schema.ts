import { z } from "zod";

export const kanbanColunaSchema = z.object({
  nome: z.string().min(1, "Nome obrigatório"),
  cor: z.string().optional().or(z.literal("")),
  wipLimit: z.coerce.number().int().min(1).optional(),
});
export type KanbanColunaInput = z.infer<typeof kanbanColunaSchema>;
