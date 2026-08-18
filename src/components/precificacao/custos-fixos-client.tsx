"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Plus, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
import { custoFixoSchema, type CustoFixoInput } from "@/lib/validators/precificacao.schema";
import { custosFixosApi, type CustoFixo } from "@/hooks/use-precificacao";
import { CurrencyInput } from "@/components/precificacao/currency-input";
import { formatCentavos } from "@/lib/utils";

const CATEGORIAS = [
  { value: "ALUGUEL", label: "Aluguel" },
  { value: "ENERGIA", label: "Energia" },
  { value: "SALARIOS_ADMIN", label: "Salários administrativos" },
  { value: "OUTRO", label: "Outro" },
];

const VAZIO: CustoFixoInput = { descricao: "", categoria: "OUTRO", valorMensalCentavos: 0 };

export function CustosFixosClient({ initialData, podeEditar }: { initialData: CustoFixo[]; podeEditar: boolean }) {
  const { data: custos = initialData } = custosFixosApi.useList();
  const toggleAtivo = custosFixosApi.useToggleAtivo();
  const total = custos.filter((c) => c.ativo).reduce((soma, c) => soma + c.valorMensalCentavos, 0);

  async function alternarAtivo(id: string, ativo: boolean) {
    try {
      await toggleAtivo.mutateAsync({ id, ativo: !ativo });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Custos Fixos</h1>
          <p className="text-muted-foreground">Despesas fixas mensais da empresa</p>
        </div>
        {podeEditar && (
          <CustoFixoFormDialog trigger={<Button><Plus className="size-4" />Novo custo fixo</Button>} />
        )}
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Descrição</TableHead>
            <TableHead>Categoria</TableHead>
            <TableHead>Valor mensal</TableHead>
            <TableHead>Status</TableHead>
            {podeEditar && <TableHead className="text-right">Ações</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {custos.map((custo) => (
            <TableRow key={custo.id}>
              <TableCell className="font-medium">{custo.descricao}</TableCell>
              <TableCell>{CATEGORIAS.find((c) => c.value === custo.categoria)?.label ?? custo.categoria}</TableCell>
              <TableCell>{formatCentavos(custo.valorMensalCentavos)}</TableCell>
              <TableCell>
                <Badge variant={custo.ativo ? "default" : "outline"}>{custo.ativo ? "Ativo" : "Inativo"}</Badge>
              </TableCell>
              {podeEditar && (
                <TableCell className="flex justify-end gap-2">
                  <CustoFixoFormDialog
                    custoFixo={custo}
                    trigger={
                      <Button variant="outline" size="sm">
                        <Pencil className="size-3.5" />
                      </Button>
                    }
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={toggleAtivo.isPending}
                    onClick={() => alternarAtivo(custo.id, custo.ativo)}
                  >
                    {custo.ativo ? "Desativar" : "Reativar"}
                  </Button>
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell colSpan={2}>Total mensal (ativos)</TableCell>
            <TableCell colSpan={podeEditar ? 3 : 2} className="font-semibold">
              {formatCentavos(total)}
            </TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </div>
  );
}

function CustoFixoFormDialog({ trigger, custoFixo }: { trigger: React.ReactNode; custoFixo?: CustoFixo }) {
  const [open, setOpen] = useState(false);
  const criar = custosFixosApi.useCreate();
  const atualizar = custosFixosApi.useUpdate(custoFixo?.id ?? "");
  const salvando = criar.isPending || atualizar.isPending;

  const form = useForm<CustoFixoInput>({
    resolver: zodResolver(custoFixoSchema),
    defaultValues: custoFixo
      ? {
          descricao: custoFixo.descricao,
          categoria: custoFixo.categoria as CustoFixoInput["categoria"],
          valorMensalCentavos: custoFixo.valorMensalCentavos,
        }
      : VAZIO,
  });

  useEffect(() => {
    if (open) {
      form.reset(
        custoFixo
          ? {
              descricao: custoFixo.descricao,
              categoria: custoFixo.categoria as CustoFixoInput["categoria"],
              valorMensalCentavos: custoFixo.valorMensalCentavos,
            }
          : VAZIO,
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  async function onSubmit(values: CustoFixoInput) {
    try {
      if (custoFixo) {
        await atualizar.mutateAsync(values);
        toast.success("Custo fixo atualizado");
      } else {
        await criar.mutateAsync(values);
        toast.success("Custo fixo cadastrado");
      }
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{custoFixo ? "Editar custo fixo" : "Novo custo fixo"}</DialogTitle>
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
                    <Input placeholder="Aluguel do galpão, Energia elétrica..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="categoria"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Categoria</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {CATEGORIAS.map((c) => (
                          <SelectItem key={c.value} value={c.value}>
                            {c.label}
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
                name="valorMensalCentavos"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Valor mensal (R$)</FormLabel>
                    <FormControl>
                      <CurrencyInput value={field.value} onChange={field.onChange} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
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
