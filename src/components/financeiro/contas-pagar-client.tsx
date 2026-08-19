"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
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
import { contaPagarSchema, type ContaPagarInput } from "@/lib/validators/financeiro.schema";
import { useContasPagar, useCreateContaPagar, useMarcarContaPagarPaga, type ContaPagar } from "@/hooks/use-financeiro";
import { CurrencyInput } from "@/components/precificacao/currency-input";
import { formatCentavos } from "@/lib/utils";

const VAZIO: ContaPagarInput = {
  fornecedorId: "",
  descricao: "",
  categoria: "",
  valorCentavos: 0,
  dataVencimento: "",
  recorrente: false,
};

function statusConta(conta: ContaPagar) {
  if (conta.status === "PAGO") return { label: "Pago", variant: "default" as const };
  const vencida = new Date(conta.dataVencimento) < new Date();
  return vencida ? { label: "Atrasado", variant: "destructive" as const } : { label: "Pendente", variant: "outline" as const };
}

export function ContasPagarClient({
  initialData,
  fornecedores,
}: {
  initialData: ContaPagar[];
  fornecedores: { id: string; nome: string }[];
}) {
  const { data: contas = initialData } = useContasPagar();
  const marcarPaga = useMarcarContaPagarPaga();
  const totalPendente = contas.filter((c) => c.status !== "PAGO").reduce((s, c) => s + c.valorCentavos, 0);

  async function pagar(id: string) {
    try {
      await marcarPaga.mutateAsync(id);
      toast.success("Conta marcada como paga");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Contas a Pagar</h1>
          <p className="text-muted-foreground">Total pendente: {formatCentavos(totalPendente)}</p>
        </div>
        <NovaContaPagarDialog fornecedores={fornecedores} />
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Descrição</TableHead>
            <TableHead>Fornecedor</TableHead>
            <TableHead>Vencimento</TableHead>
            <TableHead>Valor</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {contas.map((conta) => {
            const status = statusConta(conta);
            return (
              <TableRow key={conta.id}>
                <TableCell className="font-medium">{conta.descricao}</TableCell>
                <TableCell>{conta.fornecedor?.nome ?? "—"}</TableCell>
                <TableCell>{new Date(conta.dataVencimento).toLocaleDateString("pt-BR")}</TableCell>
                <TableCell>{formatCentavos(conta.valorCentavos)}</TableCell>
                <TableCell>
                  <Badge variant={status.variant}>{status.label}</Badge>
                </TableCell>
                <TableCell className="text-right">
                  {conta.status !== "PAGO" && (
                    <Button variant="outline" size="sm" disabled={marcarPaga.isPending} onClick={() => pagar(conta.id)}>
                      Marcar como paga
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell colSpan={3}>Total pendente</TableCell>
            <TableCell colSpan={3} className="font-semibold">
              {formatCentavos(totalPendente)}
            </TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </div>
  );
}

function NovaContaPagarDialog({ fornecedores }: { fornecedores: { id: string; nome: string }[] }) {
  const [open, setOpen] = useState(false);
  const criar = useCreateContaPagar();
  const form = useForm<ContaPagarInput>({ resolver: zodResolver(contaPagarSchema), defaultValues: VAZIO });

  useEffect(() => {
    if (open) form.reset(VAZIO);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  async function onSubmit(values: ContaPagarInput) {
    try {
      await criar.mutateAsync(values);
      toast.success("Conta a pagar cadastrada");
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
          Nova conta
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nova conta a pagar</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
            <FormField
              control={form.control}
              name="descricao"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descrição</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="fornecedorId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Fornecedor (opcional)</FormLabel>
                  <Select
                    onValueChange={(v) => field.onChange(v === "NENHUM" ? "" : v)}
                    value={field.value || "NENHUM"}
                  >
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="NENHUM">Nenhum</SelectItem>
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
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="valorCentavos"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Valor (R$)</FormLabel>
                    <FormControl>
                      <CurrencyInput value={field.value} onChange={field.onChange} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="dataVencimento"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Vencimento</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="categoria"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Categoria</FormLabel>
                  <FormControl>
                    <Input placeholder="Insumos, Aluguel, Serviços..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="recorrente"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center gap-2 space-y-0">
                  <FormControl>
                    <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                  <FormLabel className="font-normal">Conta recorrente (mensal)</FormLabel>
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
