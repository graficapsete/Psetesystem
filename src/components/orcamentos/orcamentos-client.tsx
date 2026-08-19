"use client";

import Link from "next/link";
import { Plus, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useOrcamentos, type OrcamentoListItem } from "@/hooks/use-orcamentos";
import { formatCentavos } from "@/lib/utils";

const STATUS_LABEL: Record<string, string> = {
  RASCUNHO: "Rascunho",
  ENVIADO: "Enviado",
  APROVADO: "Aprovado",
  REJEITADO: "Rejeitado",
  EXPIRADO: "Expirado",
  CONVERTIDO: "Convertido",
};

const STATUS_VARIANT: Record<string, "default" | "outline" | "secondary" | "destructive"> = {
  RASCUNHO: "outline",
  ENVIADO: "secondary",
  APROVADO: "default",
  REJEITADO: "destructive",
  EXPIRADO: "destructive",
  CONVERTIDO: "default",
};

export function OrcamentosClient({ initialData }: { initialData: OrcamentoListItem[] }) {
  const { data: orcamentos = initialData } = useOrcamentos();

  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Orçamentos</h1>
          <p className="text-muted-foreground">Propostas comerciais geradas pelo motor de precificação</p>
        </div>
        <Button asChild>
          <Link href="/orcamentos/novo">
            <Plus className="size-4" />
            Novo orçamento
          </Link>
        </Button>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Número</TableHead>
            <TableHead>Cliente</TableHead>
            <TableHead>Vendedor</TableHead>
            <TableHead>Total</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {orcamentos.map((orcamento) => (
            <TableRow key={orcamento.id}>
              <TableCell className="font-medium">
                #{orcamento.numero}
                {orcamento.versao > 1 && <span className="text-muted-foreground"> v{orcamento.versao}</span>}
              </TableCell>
              <TableCell>{orcamento.cliente.nome}</TableCell>
              <TableCell>{orcamento.vendedor.nome}</TableCell>
              <TableCell>{formatCentavos(orcamento.totalCentavos)}</TableCell>
              <TableCell>
                <Badge variant={STATUS_VARIANT[orcamento.status]}>{STATUS_LABEL[orcamento.status]}</Badge>
              </TableCell>
              <TableCell className="text-right">
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/orcamentos/${orcamento.id}`}>
                    <Eye className="size-3.5" />
                    Ver
                  </Link>
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
