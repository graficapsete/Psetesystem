"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Plus, Pencil, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { formaPagamentoSchema, type FormaPagamentoInput } from "@/lib/validators/financeiro.schema";
import {
  useFormasPagamento,
  useCreateFormaPagamento,
  useUpdateFormaPagamento,
  useToggleFormaPagamentoAtiva,
  type FormaPagamento,
} from "@/hooks/use-financeiro";
import { PercentInput } from "@/components/precificacao/currency-input";
import { formatPercentual } from "@/lib/utils";

const VAZIO: FormaPagamentoInput = {
  nome: "",
  numeroParcelasPadrao: 1,
  intervaloDiasParcelas: 30,
  prazoPrimeiroVencimentoDias: 30,
  tarifaFinanceiraPercentual: 0,
};

export function FormasPagamentoClient({ initialData }: { initialData: FormaPagamento[] }) {
  const { data: formas = initialData } = useFormasPagamento();
  const toggleAtiva = useToggleFormaPagamentoAtiva();
  const [editando, setEditando] = useState<FormaPagamento | null>(null);
  const [dialogAberto, setDialogAberto] = useState(false);

  async function alternarAtiva(id: string, ativo: boolean) {
    try {
      await toggleAtiva.mutateAsync({ id, ativo: !ativo });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  function editar(forma: FormaPagamento) {
    setEditando(forma);
    setDialogAberto(true);
  }

  function novo() {
    setEditando(null);
    setDialogAberto(true);
  }

  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Formas de Pagamento</h1>
          <p className="text-muted-foreground">
            Define como o valor do orçamento vira parcelas em Contas a Receber ao converter em produção.
          </p>
        </div>
        <Button onClick={novo}>
          <Plus className="size-4" />
          Nova forma de pagamento
        </Button>
      </div>

      {formas.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="Nenhuma forma de pagamento cadastrada"
          description="Cadastre PIX, Boleto, Cartão etc. para vincular aos orçamentos e gerar parcelas automaticamente."
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>Parcelas</TableHead>
              <TableHead>Intervalo</TableHead>
              <TableHead>1º vencimento</TableHead>
              <TableHead>Tarifa financeira</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {formas.map((f) => (
              <TableRow key={f.id}>
                <TableCell className="font-medium">{f.nome}</TableCell>
                <TableCell>{f.numeroParcelasPadrao}x</TableCell>
                <TableCell>{f.intervaloDiasParcelas} dias</TableCell>
                <TableCell>D+{f.prazoPrimeiroVencimentoDias}</TableCell>
                <TableCell>{formatPercentual(f.tarifaFinanceiraPercentual)}</TableCell>
                <TableCell>
                  <Badge variant={f.ativo ? "default" : "outline"}>{f.ativo ? "Ativa" : "Inativa"}</Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="icon" onClick={() => editar(f)} title="Editar">
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={toggleAtiva.isPending}
                      onClick={() => alternarAtiva(f.id, f.ativo)}
                    >
                      {f.ativo ? "Desativar" : "Reativar"}
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <FormaPagamentoDialog open={dialogAberto} onOpenChange={setDialogAberto} editando={editando} />
    </div>
  );
}

function FormaPagamentoDialog({
  open,
  onOpenChange,
  editando,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editando: FormaPagamento | null;
}) {
  const criar = useCreateFormaPagamento();
  const atualizar = useUpdateFormaPagamento(editando?.id ?? "");
  const form = useForm<FormaPagamentoInput>({ resolver: zodResolver(formaPagamentoSchema), defaultValues: VAZIO });
  const salvando = criar.isPending || atualizar.isPending;

  useEffect(() => {
    if (open) {
      form.reset(
        editando
          ? {
              nome: editando.nome,
              numeroParcelasPadrao: editando.numeroParcelasPadrao,
              intervaloDiasParcelas: editando.intervaloDiasParcelas,
              prazoPrimeiroVencimentoDias: editando.prazoPrimeiroVencimentoDias,
              tarifaFinanceiraPercentual: editando.tarifaFinanceiraPercentual,
            }
          : VAZIO,
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editando]);

  async function onSubmit(values: FormaPagamentoInput) {
    try {
      if (editando) await atualizar.mutateAsync(values);
      else await criar.mutateAsync(values);
      toast.success(editando ? "Forma de pagamento atualizada" : "Forma de pagamento cadastrada");
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editando ? "Editar forma de pagamento" : "Nova forma de pagamento"}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
            <FormField
              control={form.control}
              name="nome"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nome</FormLabel>
                  <FormControl>
                    <Input placeholder="PIX, Boleto, Cartão de Crédito..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="numeroParcelasPadrao"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Número de parcelas</FormLabel>
                    <FormControl>
                      <Input type="number" min={1} max={60} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="intervaloDiasParcelas"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Intervalo entre parcelas (dias)</FormLabel>
                    <FormControl>
                      <Input type="number" min={1} max={365} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="prazoPrimeiroVencimentoDias"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Prazo até o 1º vencimento (dias)</FormLabel>
                  <FormControl>
                    <Input type="number" min={0} max={365} {...field} />
                  </FormControl>
                  <FormDescription>Use 0 para à vista.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="tarifaFinanceiraPercentual"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tarifa financeira padrão (%)</FormLabel>
                  <FormControl>
                    <PercentInput value={field.value} onChange={field.onChange} />
                  </FormControl>
                  <FormDescription>Sugerida automaticamente ao escolher esta forma no orçamento.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="submit" disabled={salvando}>
                {salvando ? "Salvando..." : "Salvar"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
