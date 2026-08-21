"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Plus, Pencil, Library } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { maquinaSchema, type MaquinaInput } from "@/lib/validators/precificacao.schema";
import { maquinasApi, type Maquina } from "@/hooks/use-precificacao";
import { CurrencyInput } from "@/components/precificacao/currency-input";
import { BibliotecaDialog } from "@/components/precificacao/biblioteca-dialog";
import { BIBLIOTECA_MAQUINAS, type BibliotecaMaquina } from "@/lib/biblioteca-catalogo";
import { formatCentavos } from "@/lib/utils";

const VAZIO: MaquinaInput = {
  nome: "",
  valorAquisicaoCentavos: undefined,
  vidaUtilMeses: undefined,
  custoManutencaoMensalCentavos: 0,
  horasProdutivasMes: 160,
  custoTintaPorM2Centavos: undefined,
};

export function MaquinasClient({ initialData }: { initialData: Maquina[] }) {
  const { data: maquinas = initialData } = maquinasApi.useList();
  const toggleAtivo = maquinasApi.useToggleAtivo();
  const criarDaBiblioteca = maquinasApi.useCreate();
  const [bibliotecaAberta, setBibliotecaAberta] = useState(false);

  const nomesExistentes = useMemo(() => new Set(maquinas.map((m) => m.nome.toLowerCase())), [maquinas]);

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
          <h1 className="text-2xl font-semibold">Máquinas</h1>
          <p className="text-muted-foreground">Custo-hora calculado a partir de depreciação e manutenção</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setBibliotecaAberta(true)}>
            <Library className="size-4" />
            Biblioteca
          </Button>
          <MaquinaFormDialog trigger={<Button><Plus className="size-4" />Nova máquina</Button>} />
        </div>
      </div>

      <BibliotecaDialog
        open={bibliotecaAberta}
        onOpenChange={setBibliotecaAberta}
        titulo="Biblioteca de máquinas"
        descricao="Máquinas comuns do setor — os valores de aquisição/manutenção são estimativas, ajuste depois de adicionar."
        itens={BIBLIOTECA_MAQUINAS}
        getNome={(item) => item.nome}
        jaAdicionados={nomesExistentes}
        onAdicionar={async (item: BibliotecaMaquina) => {
          await criarDaBiblioteca.mutateAsync({
            nome: item.nome,
            valorAquisicaoCentavos: item.valorAquisicaoCentavos,
            vidaUtilMeses: item.vidaUtilMeses,
            custoManutencaoMensalCentavos: item.custoManutencaoMensalCentavos,
            horasProdutivasMes: item.horasProdutivasMes,
          });
        }}
        renderDetalhe={(item) => `${item.horasProdutivasMes}h produtivas/mês`}
      />

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nome</TableHead>
            <TableHead>Horas produtivas/mês</TableHead>
            <TableHead>Custo-hora calculado</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {maquinas.map((maquina) => (
            <TableRow key={maquina.id}>
              <TableCell className="font-medium">{maquina.nome}</TableCell>
              <TableCell>{maquina.horasProdutivasMes}h</TableCell>
              <TableCell>{formatCentavos(maquina.custoHoraCalculadoCentavos)}/h</TableCell>
              <TableCell>
                <Badge variant={maquina.ativo ? "default" : "outline"}>
                  {maquina.ativo ? "Ativa" : "Inativa"}
                </Badge>
              </TableCell>
              <TableCell className="flex justify-end gap-2">
                <MaquinaFormDialog
                  maquina={maquina}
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
                  onClick={() => alternarAtivo(maquina.id, maquina.ativo)}
                >
                  {maquina.ativo ? "Desativar" : "Reativar"}
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function MaquinaFormDialog({ trigger, maquina }: { trigger: React.ReactNode; maquina?: Maquina }) {
  const [open, setOpen] = useState(false);
  const criar = maquinasApi.useCreate();
  const atualizar = maquinasApi.useUpdate(maquina?.id ?? "");
  const salvando = criar.isPending || atualizar.isPending;

  const form = useForm<MaquinaInput>({
    resolver: zodResolver(maquinaSchema),
    defaultValues: maquina
      ? {
          nome: maquina.nome,
          valorAquisicaoCentavos: maquina.valorAquisicaoCentavos ?? undefined,
          vidaUtilMeses: maquina.vidaUtilMeses ?? undefined,
          custoManutencaoMensalCentavos: maquina.custoManutencaoMensalCentavos,
          horasProdutivasMes: maquina.horasProdutivasMes,
          custoTintaPorM2Centavos: maquina.custoTintaPorM2Centavos ?? undefined,
        }
      : VAZIO,
  });

  useEffect(() => {
    if (open) {
      form.reset(
        maquina
          ? {
              nome: maquina.nome,
              valorAquisicaoCentavos: maquina.valorAquisicaoCentavos ?? undefined,
              vidaUtilMeses: maquina.vidaUtilMeses ?? undefined,
              custoManutencaoMensalCentavos: maquina.custoManutencaoMensalCentavos,
              horasProdutivasMes: maquina.horasProdutivasMes,
              custoTintaPorM2Centavos: maquina.custoTintaPorM2Centavos ?? undefined,
            }
          : VAZIO,
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  async function onSubmit(values: MaquinaInput) {
    try {
      if (maquina) {
        await atualizar.mutateAsync(values);
        toast.success("Máquina atualizada");
      } else {
        await criar.mutateAsync(values);
        toast.success("Máquina cadastrada");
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
          <DialogTitle>{maquina ? "Editar máquina" : "Nova máquina"}</DialogTitle>
          <DialogDescription>O custo-hora é recalculado automaticamente ao salvar.</DialogDescription>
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
                    <Input placeholder="Impressora solvente, Plotter de recorte..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="valorAquisicaoCentavos"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Valor de aquisição (R$)</FormLabel>
                    <FormControl>
                      <CurrencyInput value={field.value} onChange={field.onChange} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="vidaUtilMeses"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Vida útil (meses)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min="1"
                        value={field.value ?? ""}
                        onChange={(e) => field.onChange(e.target.value === "" ? undefined : e.target.value)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="custoManutencaoMensalCentavos"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Manutenção mensal (R$)</FormLabel>
                    <FormControl>
                      <CurrencyInput value={field.value} onChange={field.onChange} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="horasProdutivasMes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Horas produtivas/mês</FormLabel>
                    <FormControl>
                      <Input type="number" min="1" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="custoTintaPorM2Centavos"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Custo de tinta/consumíveis por m² (R$)</FormLabel>
                  <FormControl>
                    <CurrencyInput value={field.value} onChange={field.onChange} />
                  </FormControl>
                  <p className="text-muted-foreground text-xs">
                    Só para máquinas de impressão — deixe em branco para plotters de corte, calandras etc.
                  </p>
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
