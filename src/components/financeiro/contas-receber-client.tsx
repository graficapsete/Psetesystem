"use client";

import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useContasReceber, useMarcarContaReceberRecebida, type ContaReceber } from "@/hooks/use-financeiro";
import { formatCentavos } from "@/lib/utils";

function statusConta(conta: ContaReceber) {
  if (conta.status === "PAGO") return { label: "Recebido", variant: "default" as const };
  const vencida = new Date(conta.dataVencimento) < new Date();
  return vencida ? { label: "Atrasado", variant: "destructive" as const } : { label: "Pendente", variant: "outline" as const };
}

export function ContasReceberClient({ initialData }: { initialData: ContaReceber[] }) {
  const { data: contas = initialData } = useContasReceber();
  const marcarRecebida = useMarcarContaReceberRecebida();
  const totalPendente = contas.filter((c) => c.status !== "PAGO").reduce((s, c) => s + c.valorCentavos, 0);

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
          {contas.map((conta) => {
            const status = statusConta(conta);
            return (
              <TableRow key={conta.id}>
                <TableCell className="font-medium">{conta.descricao}</TableCell>
                <TableCell>{conta.cliente.nome}</TableCell>
                <TableCell>{new Date(conta.dataVencimento).toLocaleDateString("pt-BR")}</TableCell>
                <TableCell>{formatCentavos(conta.valorCentavos)}</TableCell>
                <TableCell>
                  <Badge variant={status.variant}>{status.label}</Badge>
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
    </div>
  );
}
