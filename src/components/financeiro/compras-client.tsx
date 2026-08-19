"use client";

import { useEffect, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { compraSchema, type CompraInput } from "@/lib/validators/compras.schema";
import { useCompras, useCreateCompra, useReceberCompra, type CompraListItem } from "@/hooks/use-compras";
import { CurrencyInput } from "@/components/precificacao/currency-input";
import { formatCentavos } from "@/lib/utils";

const STATUS_LABEL: Record<string, string> = { PENDENTE: "Pendente", RECEBIDA: "Recebida", CANCELADA: "Cancelada" };

export function ComprasClient({
  initialData,
  fornecedores,
  insumos,
}: {
  initialData: CompraListItem[];
  fornecedores: { id: string; nome: string }[];
  insumos: { id: string; nome: string; unidadeMedida: string }[];
}) {
  const { data: compras = initialData } = useCompras();
  const receber = useReceberCompra();

  async function marcarRecebida(id: string) {
    try {
      await receber.mutateAsync(id);
      toast.success("Compra recebida — estoque atualizado e conta a pagar gerada");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Compras</h1>
          <p className="text-muted-foreground">Ao receber, dá entrada no estoque e gera a conta a pagar</p>
        </div>
        <NovaCompraDialog fornecedores={fornecedores} insumos={insumos} />
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Número</TableHead>
            <TableHead>Fornecedor</TableHead>
            <TableHead>Itens</TableHead>
            <TableHead>Valor</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {compras.map((c) => (
            <TableRow key={c.id}>
              <TableCell className="font-medium">#{c.numero}</TableCell>
              <TableCell>{c.fornecedor.nome}</TableCell>
              <TableCell>{c.itens.length}</TableCell>
              <TableCell>{formatCentavos(c.valorTotalCentavos)}</TableCell>
              <TableCell>
                <Badge variant={c.status === "RECEBIDA" ? "default" : "outline"}>{STATUS_LABEL[c.status]}</Badge>
              </TableCell>
              <TableCell className="text-right">
                {c.status === "PENDENTE" && (
                  <Button variant="outline" size="sm" disabled={receber.isPending} onClick={() => marcarRecebida(c.id)}>
                    Marcar como recebida
                  </Button>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

const VAZIO: CompraInput = { fornecedorId: "", observacoes: "", itens: [] };

function NovaCompraDialog({
  fornecedores,
  insumos,
}: {
  fornecedores: { id: string; nome: string }[];
  insumos: { id: string; nome: string; unidadeMedida: string }[];
}) {
  const [open, setOpen] = useState(false);
  const criar = useCreateCompra();
  const form = useForm<CompraInput>({ resolver: zodResolver(compraSchema), defaultValues: VAZIO });
  const { fields, append, remove } = useFieldArray({ control: form.control, name: "itens" });

  useEffect(() => {
    if (open) form.reset(VAZIO);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  async function onSubmit(values: CompraInput) {
    try {
      await criar.mutateAsync(values);
      toast.success("Compra cadastrada");
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="size-4" />
          Nova compra
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Nova compra</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
            <FormField
              control={form.control}
              name="fornecedorId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Fornecedor</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Selecione um fornecedor" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {fornecedores.map((f) => (
                        <SelectItem key={f.id} value={f.id}>
                          {f.nome}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid gap-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Itens</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => append({ insumoId: "", quantidade: 1, valorUnitarioCentavos: 0 })}
                >
                  <Plus className="size-3.5" />
                  Adicionar item
                </Button>
              </div>
              {fields.length === 0 && <p className="text-muted-foreground text-sm">Nenhum item adicionado.</p>}
              {fields.map((fieldItem, index) => (
                <div key={fieldItem.id} className="grid grid-cols-[1fr_90px_110px_auto] items-end gap-2 rounded-md border p-2">
                  <FormField
                    control={form.control}
                    name={`itens.${index}.insumoId`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">Material</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder="Selecione" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {insumos.map((i) => (
                              <SelectItem key={i.id} value={i.id}>
                                {i.nome}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name={`itens.${index}.quantidade`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">Qtd.</FormLabel>
                        <FormControl>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            className="border-input h-9 w-full rounded-md border bg-transparent px-2 text-sm"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name={`itens.${index}.valorUnitarioCentavos`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">Valor unit. (R$)</FormLabel>
                        <FormControl>
                          <CurrencyInput value={field.value} onChange={field.onChange} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)}>
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              ))}
              {form.formState.errors.itens && !Array.isArray(form.formState.errors.itens) && (
                <p className="text-destructive text-sm">{form.formState.errors.itens.message}</p>
              )}
            </div>

            <FormField
              control={form.control}
              name="observacoes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Observações</FormLabel>
                  <FormControl>
                    <Textarea rows={2} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="submit" disabled={criar.isPending}>
                {criar.isPending ? "Salvando..." : "Salvar"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
