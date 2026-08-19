"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge, type StatusTone } from "@/components/ui/status-badge";
import { SearchInput } from "@/components/ui/search-input";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useContasReceber, useMarcarContaReceberRecebida, type ContaReceber } from "@/hooks/use-financeiro";
import { formatCentavos } from "@/lib/utils";

function statusConta(conta: ContaReceber): { label: string; tone: StatusTone } {
  if (conta.status === "PAGO") return { label: "Recebido", tone: "success" };
  const vencida = new Date(conta.dataVencimento) < new Date();
  return vencida ? { label: "Atrasado", tone: "danger" } : { label: "Pendente", tone: "warning" };
}

export function ContasReceberClient({ initialData }: { initialData: ContaReceber[] }) {
  const { data: contas = initialData } = useContasReceber();
  const marcarRecebida = useMarcarContaReceberRecebida();
  const [busca, setBusca] = useState("");
  const totalPendente = contas.filter((c) => c.status !== "PAGO").reduce((s, c) => s + c.valorCentavos, 0);

  const filtradas = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (!termo) return contas;
    return contas.filter(
      (c) => c.descricao.toLowerCase().includes(termo) || c.cliente.nome.toLowerCase().includes(termo),
    );
  }, [contas, busca]);

  async function receber(id: string) {
    try {
      await marcarRecebida.mutateAsync(id);
      toast.success("Conta marcada como recebida");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  return (
    <div className="grid gap-4">
      <div>
        <h1 className="text-2xl font-semibold">Contas a Receber</h1>
        <p className="text-muted-foreground">
          Geradas automaticamente ao converter orçamentos aprovados. Total pendente: {formatCentavos(totalPendente)}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <SearchInput
          value={busca}
          onChange={setBusca}
          placeholder="Buscar por descrição ou cliente..."
          className="max-w-sm"
        />
        {busca && (
          <span className="text-muted-foreground text-sm">
            {filtradas.length} de {contas.length}
          </span>
        )}
      </div>

      {filtradas.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title={contas.length === 0 ? "Nenhuma conta a receber" : "Nenhuma conta encontrada"}
          description={
            contas.length === 0
              ? "Contas a receber são geradas automaticamente ao converter orçamentos aprovados."
              : "Ajuste a busca para ver outros resultados."
          }
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Descrição</TableHead>
              <TableHead>Cliente</TableHead>
              <TableHead>Vencimento</TableHead>
              <TableHead>Valor</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtradas.map((conta) => {
              const status = statusConta(conta);
              return (
                <TableRow key={conta.id}>
                  <TableCell className="font-medium">{conta.descricao}</TableCell>
                  <TableCell>{conta.cliente.nome}</TableCell>
                  <TableCell>{new Date(conta.dataVencimento).toLocaleDateString("pt-BR")}</TableCell>
                  <TableCell>{formatCentavos(conta.valorCentavos)}</TableCell>
                  <TableCell>
                    <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                  </TableCell>
                  <TableCell className="text-right">
                    {conta.status !== "PAGO" && (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={marcarRecebida.isPending}
                        onClick={() => receber(conta.id)}
                      >
                        Marcar como recebida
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
      )}
    </div>
  );
}
