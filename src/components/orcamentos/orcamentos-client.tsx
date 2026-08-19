"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Eye, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { SearchInput } from "@/components/ui/search-input";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useOrcamentos, type OrcamentoListItem } from "@/hooks/use-orcamentos";
import { formatCentavos, cn } from "@/lib/utils";
import { ORCAMENTO_STATUS_LABEL as STATUS_LABEL, ORCAMENTO_STATUS_TONE as STATUS_TONE } from "@/lib/orcamento-status";

export function OrcamentosClient({ initialData }: { initialData: OrcamentoListItem[] }) {
  const router = useRouter();
  const { data: orcamentos = initialData } = useOrcamentos();
  const [busca, setBusca] = useState("");
  const [status, setStatus] = useState("TODOS");

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return orcamentos.filter((o) => {
      if (status !== "TODOS" && o.status !== status) return false;
      if (!termo) return true;
      return (
        o.cliente.nome.toLowerCase().includes(termo) ||
        o.vendedor.nome.toLowerCase().includes(termo) ||
        `#${o.numero}`.includes(termo)
      );
    });
  }, [orcamentos, busca, status]);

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

      <div className="flex flex-wrap items-center gap-2">
        <SearchInput
          value={busca}
          onChange={setBusca}
          placeholder="Buscar por número, cliente ou vendedor..."
          className="max-w-sm"
        />
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="TODOS">Todos os status</SelectItem>
            {Object.entries(STATUS_LABEL).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {(busca || status !== "TODOS") && (
          <span className="text-muted-foreground text-sm">
            {filtrados.length} de {orcamentos.length}
          </span>
        )}
      </div>

      {filtrados.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={orcamentos.length === 0 ? "Nenhum orçamento ainda" : "Nenhum orçamento encontrado"}
          description={
            orcamentos.length === 0
              ? "Crie o primeiro orçamento para começar a gerar propostas comerciais."
              : "Ajuste a busca ou o filtro de status para ver outros resultados."
          }
          action={
            orcamentos.length === 0 ? (
              <Button asChild size="sm">
                <Link href="/orcamentos/novo">
                  <Plus className="size-3.5" />
                  Novo orçamento
                </Link>
              </Button>
            ) : undefined
          }
        />
      ) : (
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
            {filtrados.map((orcamento) => (
              <TableRow
                key={orcamento.id}
                className="hover:bg-muted/50 cursor-pointer"
                onClick={() => router.push(`/orcamentos/${orcamento.id}`)}
              >
                <TableCell className="font-medium">
                  #{orcamento.numero}
                  {orcamento.versao > 1 && <span className="text-muted-foreground"> v{orcamento.versao}</span>}
                </TableCell>
                <TableCell>{orcamento.cliente.nome}</TableCell>
                <TableCell>{orcamento.vendedor.nome}</TableCell>
                <TableCell className={cn(orcamento.status === "REJEITADO" && "text-muted-foreground line-through")}>
                  {formatCentavos(orcamento.totalCentavos)}
                </TableCell>
                <TableCell>
                  <StatusBadge tone={STATUS_TONE[orcamento.status]}>{STATUS_LABEL[orcamento.status]}</StatusBadge>
                </TableCell>
                <TableCell className="text-right">
                  <Button variant="outline" size="sm" asChild onClick={(e) => e.stopPropagation()}>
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
      )}
    </div>
  );
}
