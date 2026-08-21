import { z } from "zod";

export const itemCompraSchema = z.object({
  insumoId: z.string().min(1, "Selecione um material"),
  quantidade: z.coerce.number().min(0.001, "Quantidade deve ser maior que zero"),
  valorUnitarioCentavos: z.coerce.number().int().min(0),
});
export type ItemCompraInput = z.infer<typeof itemCompraSchema>;

export const compraSchema = z.object({
  fornecedorId: z.string().min(1, "Selecione um fornecedor"),
  observacoes: z.string().optional().or(z.literal("")),
  itens: z.array(itemCompraSchema).min(1, "Adicione ao menos um item"),
});
export type CompraInput = z.infer<typeof compraSchema>;

export const ajusteEstoqueSchema = z.object({
  tipo: z.enum(["ENTRADA", "SAIDA"]),
  quantidade: z.coerce.number().min(0.001, "Quantidade deve ser maior que zero"),
  observacoes: z.string().optional().or(z.literal("")),
});
export type AjusteEstoqueInput = z.infer<typeof ajusteEstoqueSchema>;

export const consumoProducaoSchema = z.object({
  insumoId: z.string().min(1, "Selecione um material"),
  quantidade: z.coerce.number().min(0.001, "Quantidade deve ser maior que zero"),
});
export type ConsumoProducaoInput = z.infer<typeof consumoProducaoSchema>;
