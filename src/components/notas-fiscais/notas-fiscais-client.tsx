"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Plus, ScrollText, Download, Ban, Trash2, Paperclip } from "lucide-react";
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
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { notaFiscalSchema, type NotaFiscalInput } from "@/lib/validators/nota-fiscal.schema";
import {
  useNotasFiscais,
  useCriarNotaFiscal,
  useCancelarNotaFiscal,
  useExcluirNotaFiscal,
  type NotaFiscalItem,
} from "@/hooks/use-notas-fiscais";
import { CurrencyInput } from "@/components/precificacao/currency-input";
import { formatCentavos } from "@/lib/utils";

type OrcamentoOpcao = { id: string; numero: number; cliente: { nome: string }; totalCentavos: number };

const VAZIO: NotaFiscalInput = {
  tipo: "NFE",
  numero: "",
  serie: "",
  chaveAcesso: "",
  valorCentavos: 0,
  dataEmissao: new Date().toISOString().slice(0, 10),
  observacoes: "",
  orcamentoId: "",
  contaReceberId: "",
};

const TIPO_LABEL: Record<string, string> = { NFE: "NF-e", NFSE: "NFS-e" };

function statusNota(status: string): { label: string; tone: StatusTone } {
  return status === "CANCELADA" ? { label: "Cancelada", tone: "danger" } : { label: "Emitida", tone: "success" };
}

export function NotasFiscaisClient({
  initialData,
  orcamentos,
}: {
  initialData: NotaFiscalItem[];
  orcamentos: OrcamentoOpcao[];
}) {
  const { data: notas = initialData } = useNotasFiscais();
  const cancelar = useCancelarNotaFiscal();
  const excluir = useExcluirNotaFiscal();
  const [busca, setBusca] = useState("");

  const filtradas = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (!termo) return notas;
    return notas.filter(
      (n) =>
        n.numero.toLowerCase().includes(termo) ||
        (n.orcamento?.cliente.nome.toLowerCase().includes(termo) ?? false) ||
        (n.chaveAcesso ?? "").toLowerCase().includes(termo),
    );
  }, [notas, busca]);

  async function cancelarNota(id: string) {
    if (!confirm("Cancelar esta nota fiscal? Ela continuará no histórico, marcada como cancelada.")) return;
    try {
      await cancelar.mutateAsync(id);
      toast.success("Nota fiscal cancelada");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  async function excluirNota(id: string) {
    if (!confirm("Excluir permanentemente este registro de nota fiscal?")) return;
    try {
      await excluir.mutateAsync(id);
      toast.success("Registro excluído");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Notas Fiscais</h1>
          <p className="text-muted-foreground">
            Controle das notas emitidas fora do sistema — a emissão real exige certificado digital junto à SEFAZ.
          </p>
        </div>
        <NovaNotaFiscalDialog orcamentos={orcamentos} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <SearchInput
          value={busca}
          onChange={setBusca}
          placeholder="Buscar por número, cliente ou chave de acesso..."
          className="max-w-sm"
        />
        {busca && (
          <span className="text-muted-foreground text-sm">
            {filtradas.length} de {notas.length}
          </span>
        )}
      </div>

      {filtradas.length === 0 ? (
        <EmptyState
          icon={ScrollText}
          title={notas.length === 0 ? "Nenhuma nota fiscal registrada" : "Nenhuma nota encontrada"}
          description={
            notas.length === 0
              ? "Registre aqui as notas emitidas no seu emissor fiscal para manter o controle vinculado aos orçamentos."
              : "Ajuste a busca para ver outros resultados."
          }
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tipo</TableHead>
              <TableHead>Número / Série</TableHead>
              <TableHead>Cliente / Orçamento</TableHead>
              <TableHead>Valor</TableHead>
              <TableHead>Emissão</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtradas.map((n) => {
              const status = statusNota(n.status);
              return (
                <TableRow key={n.id}>
                  <TableCell>{TIPO_LABEL[n.tipo] ?? n.tipo}</TableCell>
                  <TableCell className="font-medium">
                    {n.numero}
                    {n.serie && ` / ${n.serie}`}
                  </TableCell>
                  <TableCell>
                    {n.orcamento ? (
                      <>
                        {n.orcamento.cliente.nome}{" "}
                        <span className="text-muted-foreground">(Orç. #{n.orcamento.numero})</span>
                      </>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell>{formatCentavos(n.valorCentavos)}</TableCell>
                  <TableCell>{new Date(n.dataEmissao).toLocaleDateString("pt-BR")}</TableCell>
                  <TableCell>
                    <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      {n.nomeArquivo && (
                        <Button variant="ghost" size="icon" asChild title="Baixar anexo">
                          <a href={`/api/notas-fiscais/${n.id}/arquivo`} target="_blank" rel="noopener noreferrer">
                            <Download className="size-4" />
                          </a>
                        </Button>
                      )}
                      {n.status !== "CANCELADA" && (
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Cancelar nota"
                          disabled={cancelar.isPending}
                          onClick={() => cancelarNota(n.id)}
                        >
                          <Ban className="size-4" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Excluir registro"
                        disabled={excluir.isPending}
                        onClick={() => excluirNota(n.id)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </div>
  );
}

function NovaNotaFiscalDialog({ orcamentos }: { orcamentos: OrcamentoOpcao[] }) {
  const [open, setOpen] = useState(false);
  const criar = useCriarNotaFiscal();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const form = useForm<NotaFiscalInput>({ resolver: zodResolver(notaFiscalSchema), defaultValues: VAZIO });

  useEffect(() => {
    if (open) {
      form.reset(VAZIO);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  async function onSubmit(values: NotaFiscalInput) {
    try {
      const formData = new FormData();
      Object.entries(values).forEach(([key, value]) => formData.append(key, String(value ?? "")));
      const file = fileInputRef.current?.files?.[0];
      if (file) formData.append("file", file);
      await criar.mutateAsync(formData);
      toast.success("Nota fiscal registrada");
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  function selecionarOrcamento(id: string) {
    form.setValue("orcamentoId", id === "NENHUM" ? "" : id);
    if (id !== "NENHUM") {
      const orcamento = orcamentos.find((o) => o.id === id);
      if (orcamento) form.setValue("valorCentavos", orcamento.totalCentavos);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="size-4" />
          Registrar nota fiscal
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Registrar nota fiscal</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="tipo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tipo</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="NFE">NF-e</SelectItem>
                        <SelectItem value="NFSE">NFS-e</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="numero"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Número</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="orcamentoId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Orçamento vinculado (opcional)</FormLabel>
                  <Select onValueChange={selecionarOrcamento} value={field.value || "NENHUM"}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="NENHUM">Nenhum</SelectItem>
                      {orcamentos.map((o) => (
                        <SelectItem key={o.id} value={o.id}>
                          #{o.numero} — {o.cliente.nome} ({formatCentavos(o.totalCentavos)})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>Ao selecionar, o valor é preenchido automaticamente.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="serie"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Série (opcional)</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="dataEmissao"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Data de emissão</FormLabel>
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
              name="chaveAcesso"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Chave de acesso (opcional, 44 dígitos para NF-e)</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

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

            <div className="grid gap-1.5">
              <label className="text-sm font-medium">Anexo (XML/PDF, opcional)</label>
              <div className="flex items-center gap-2">
                <Paperclip className="text-muted-foreground size-4" />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.xml,.png,.jpg,.jpeg"
                  className="text-sm"
                />
              </div>
            </div>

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
