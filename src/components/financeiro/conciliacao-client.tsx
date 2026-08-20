"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { Upload, CheckCircle2, FileWarning, Landmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/ui/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  useImportarOfx,
  useConfirmarConciliacao,
  useCriarLancamentoManual,
  type SugestaoConciliacaoDTO,
} from "@/hooks/use-conciliacao";
import { formatCentavos } from "@/lib/utils";

type StatusLinha = "pendente" | "confirmada" | "manual" | "ignorada";

export function ConciliacaoClient() {
  const importar = useImportarOfx();
  const confirmar = useConfirmarConciliacao();
  const lancamentoManual = useCriarLancamentoManual();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [sugestoes, setSugestoes] = useState<SugestaoConciliacaoDTO[] | null>(null);
  const [statusPorFitid, setStatusPorFitid] = useState<Record<string, StatusLinha>>({});

  async function selecionarArquivo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const formData = new FormData();
      formData.append("file", file);
      const resultado = await importar.mutateAsync(formData);
      setSugestoes(resultado);
      setStatusPorFitid({});
      toast.success(`${resultado.length} transações encontradas no extrato`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao importar o extrato");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function confirmarLinha(item: SugestaoConciliacaoDTO) {
    if (!item.sugestao) return;
    try {
      await confirmar.mutateAsync({ tipo: item.sugestao.tipo, id: item.sugestao.id, data: item.transacao.data });
      setStatusPorFitid((s) => ({ ...s, [item.transacao.fitid]: "confirmada" }));
      toast.success("Conciliação confirmada");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  async function registrarManual(item: SugestaoConciliacaoDTO) {
    try {
      await lancamentoManual.mutateAsync({
        tipo: item.transacao.valorCentavos < 0 ? "SAIDA" : "ENTRADA",
        descricao: item.transacao.descricao,
        valorCentavos: Math.abs(item.transacao.valorCentavos),
        data: item.transacao.data,
      });
      setStatusPorFitid((s) => ({ ...s, [item.transacao.fitid]: "manual" }));
      toast.success("Lançamento registrado no fluxo de caixa");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Conciliação Bancária</h1>
          <p className="text-muted-foreground">
            Importe o extrato do banco (.ofx) para casar automaticamente com contas a pagar e receber pendentes.
          </p>
        </div>
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".ofx"
            className="hidden"
            onChange={selecionarArquivo}
          />
          <Button onClick={() => fileInputRef.current?.click()} disabled={importar.isPending}>
            <Upload className="size-4" />
            {importar.isPending ? "Importando..." : "Importar extrato OFX"}
          </Button>
        </div>
      </div>

      {sugestoes === null ? (
        <EmptyState
          icon={Landmark}
          title="Nenhum extrato importado ainda"
          description="Exporte o extrato do seu banco em formato OFX e importe aqui para conciliar com o financeiro."
        />
      ) : sugestoes.length === 0 ? (
        <EmptyState icon={FileWarning} title="Nenhuma transação encontrada" description="Verifique o arquivo OFX exportado pelo banco." />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Data</TableHead>
              <TableHead>Descrição (extrato)</TableHead>
              <TableHead>Valor</TableHead>
              <TableHead>Correspondência</TableHead>
              <TableHead className="text-right">Ação</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sugestoes.map((item) => {
              const status = statusPorFitid[item.transacao.fitid] ?? "pendente";
              return (
                <TableRow key={item.transacao.fitid}>
                  <TableCell>{new Date(`${item.transacao.data}T00:00:00`).toLocaleDateString("pt-BR")}</TableCell>
                  <TableCell className="max-w-[220px] truncate" title={item.transacao.descricao}>
                    {item.transacao.descricao}
                  </TableCell>
                  <TableCell
                    className={item.transacao.valorCentavos < 0 ? "text-red-700 dark:text-red-400" : "text-emerald-700 dark:text-emerald-400"}
                  >
                    {formatCentavos(Math.abs(item.transacao.valorCentavos))}
                    {item.transacao.valorCentavos < 0 ? " (saída)" : " (entrada)"}
                  </TableCell>
                  <TableCell>
                    {item.sugestao ? (
                      <span>
                        {item.sugestao.tipo === "CONTA_PAGAR" ? "Conta a pagar" : "Conta a receber"}:{" "}
                        {item.sugestao.descricao}
                      </span>
                    ) : (
                      <StatusBadge tone="warning">Sem correspondência</StatusBadge>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {status === "confirmada" || status === "manual" ? (
                      <span className="inline-flex items-center gap-1 text-sm text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="size-4" />
                        {status === "confirmada" ? "Conciliada" : "Lançada"}
                      </span>
                    ) : item.sugestao ? (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={confirmar.isPending}
                        onClick={() => confirmarLinha(item)}
                      >
                        Confirmar conciliação
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={lancamentoManual.isPending}
                        onClick={() => registrarManual(item)}
                      >
                        Registrar lançamento
                      </Button>
                    )}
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
