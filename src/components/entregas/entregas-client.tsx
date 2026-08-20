"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Plus, Truck, Trash2, PackageCheck, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { StatusBadge, type StatusTone } from "@/components/ui/status-badge";
import { SearchInput } from "@/components/ui/search-input";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { entregaSchema, type EntregaInput } from "@/lib/validators/entrega.schema";
import {
  useEntregas,
  useOrdensSemEntrega,
  useCriarEntrega,
  useAtualizarStatusEntrega,
  useExcluirEntrega,
  type EntregaItem,
  type OrdemDisponivel,
} from "@/hooks/use-entregas";

const VAZIO: EntregaInput = { ordemProducaoId: "", responsavel: "", endereco: "", dataPrevista: "", observacoes: "" };

const STATUS_LABEL: Record<string, string> = {
  AGUARDANDO: "Aguardando",
  SAIU_PARA_ENTREGA: "Saiu para entrega",
  ENTREGUE: "Entregue",
};

const STATUS_TONE: Record<string, StatusTone> = {
  AGUARDANDO: "warning",
  SAIU_PARA_ENTREGA: "info",
  ENTREGUE: "success",
};

function enderecoTexto(e: EntregaItem): string {
  if (e.endereco) return e.endereco;
  const end = e.ordemProducao.orcamento.enderecoEntrega;
  if (!end) return e.ordemProducao.orcamento.logistica ?? "—";
  return `${end.logradouro}${end.numero ? `, ${end.numero}` : ""} — ${end.bairro ? `${end.bairro}, ` : ""}${end.cidade}/${end.uf}`;
}

export function EntregasClient({
  initialData,
  ordensDisponiveis,
}: {
  initialData: EntregaItem[];
  ordensDisponiveis: OrdemDisponivel[];
}) {
  const { data: entregas = initialData } = useEntregas();
  const atualizarStatus = useAtualizarStatusEntrega();
  const excluir = useExcluirEntrega();
  const [busca, setBusca] = useState("");

  const filtradas = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (!termo) return entregas;
    return entregas.filter(
      (e) =>
        String(e.ordemProducao.numero).includes(termo) ||
        e.ordemProducao.orcamento.cliente.nome.toLowerCase().includes(termo) ||
        (e.responsavel ?? "").toLowerCase().includes(termo),
    );
  }, [entregas, busca]);

  async function avancarStatus(entrega: EntregaItem) {
    const proximo = entrega.status === "AGUARDANDO" ? "SAIU_PARA_ENTREGA" : "ENTREGUE";
    try {
      await atualizarStatus.mutateAsync({ id: entrega.id, status: proximo });
      toast.success(`Marcado como ${STATUS_LABEL[proximo].toLowerCase()}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  async function excluirEntrega(id: string) {
    if (!confirm("Remover o controle de entrega desta OP?")) return;
    try {
      await excluir.mutateAsync(id);
      toast.success("Controle de entrega removido");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Entregas</h1>
          <p className="text-muted-foreground">Acompanhe o status de entrega das ordens de produção concluídas.</p>
        </div>
        <NovaEntregaDialog ordensDisponiveis={ordensDisponiveis} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <SearchInput
          value={busca}
          onChange={setBusca}
          placeholder="Buscar por OP, cliente ou responsável..."
          className="max-w-sm"
        />
        {busca && (
          <span className="text-muted-foreground text-sm">
            {filtradas.length} de {entregas.length}
          </span>
        )}
      </div>

      {filtradas.length === 0 ? (
        <EmptyState
          icon={Truck}
          title={entregas.length === 0 ? "Nenhuma entrega em acompanhamento" : "Nenhuma entrega encontrada"}
          description={
            entregas.length === 0
              ? "Registre o controle de entrega de uma ordem de produção para acompanhar aqui."
              : "Ajuste a busca para ver outros resultados."
          }
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>OP / Cliente</TableHead>
              <TableHead>Responsável</TableHead>
              <TableHead>Endereço</TableHead>
              <TableHead>Prevista</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtradas.map((e) => (
              <TableRow key={e.id}>
                <TableCell className="font-medium">
                  OP #{e.ordemProducao.numero}
                  <div className="text-muted-foreground text-xs font-normal">
                    {e.ordemProducao.orcamento.cliente.nome}
                  </div>
                </TableCell>
                <TableCell>{e.responsavel ?? "—"}</TableCell>
                <TableCell className="max-w-[220px] truncate" title={enderecoTexto(e)}>
                  {enderecoTexto(e)}
                </TableCell>
                <TableCell>{e.dataPrevista ? new Date(e.dataPrevista).toLocaleDateString("pt-BR") : "—"}</TableCell>
                <TableCell>
                  <StatusBadge tone={STATUS_TONE[e.status]}>{STATUS_LABEL[e.status]}</StatusBadge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    {e.status !== "ENTREGUE" && (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={atualizarStatus.isPending}
                        onClick={() => avancarStatus(e)}
                      >
                        {e.status === "AGUARDANDO" ? (
                          <>
                            <Send className="size-3.5" />
                            Saiu para entrega
                          </>
                        ) : (
                          <>
                            <PackageCheck className="size-3.5" />
                            Marcar entregue
                          </>
                        )}
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Remover"
                      disabled={excluir.isPending}
                      onClick={() => excluirEntrega(e.id)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}

function NovaEntregaDialog({ ordensDisponiveis: initialOrdens }: { ordensDisponiveis: OrdemDisponivel[] }) {
  const [open, setOpen] = useState(false);
  const { data: ordensDisponiveis = initialOrdens } = useOrdensSemEntrega();
  const criar = useCriarEntrega();
  const form = useForm<EntregaInput>({ resolver: zodResolver(entregaSchema), defaultValues: VAZIO });

  useEffect(() => {
    if (open) form.reset(VAZIO);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  async function onSubmit(values: EntregaInput) {
    try {
      await criar.mutateAsync(values);
      toast.success("Controle de entrega criado");
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button disabled={ordensDisponiveis.length === 0} title={ordensDisponiveis.length === 0 ? "Todas as OPs já têm controle de entrega" : undefined}>
          <Plus className="size-4" />
          Registrar entrega
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Registrar controle de entrega</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
            <FormField
              control={form.control}
              name="ordemProducaoId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Ordem de Produção</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Selecione a OP" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {ordensDisponiveis.map((o) => (
                        <SelectItem key={o.id} value={o.id}>
                          OP #{o.numero} — {o.orcamento.cliente.nome} (Orç. #{o.orcamento.numero})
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
              name="responsavel"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Responsável pela entrega (opcional)</FormLabel>
                  <FormControl>
                    <Input placeholder="Nome do motorista/entregador" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="endereco"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Endereço (opcional)</FormLabel>
                    <FormControl>
                      <Input placeholder="Usa o do orçamento se vazio" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="dataPrevista"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Data prevista (opcional)</FormLabel>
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
