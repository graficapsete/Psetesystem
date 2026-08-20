"use client";

import { useMemo, useState } from "react";
import { History } from "lucide-react";
import { StatusBadge, type StatusTone } from "@/components/ui/status-badge";
import { SearchInput } from "@/components/ui/search-input";
import { EmptyState } from "@/components/ui/empty-state";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAuditLog, type AuditLogItem } from "@/hooks/use-auditoria";

const ACAO_TONE: Record<string, StatusTone> = {
  CRIAR: "info",
  ATUALIZAR: "neutral",
  EXCLUIR: "danger",
  ATIVAR: "success",
  DESATIVAR: "neutral",
  APROVAR: "success",
  REJEITAR: "danger",
  ENVIAR: "info",
  CONVERTER: "success",
  PAGAR: "success",
  RECEBER: "success",
  STATUS: "info",
};

export function AuditoriaClient({ initialData }: { initialData: AuditLogItem[] }) {
  const [busca, setBusca] = useState("");
  const [entidade, setEntidade] = useState("TODAS");
  const { data: eventos = initialData } = useAuditLog({
    busca: busca || undefined,
    entidade: entidade === "TODAS" ? undefined : entidade,
  });

  const entidades = useMemo(() => Array.from(new Set(initialData.map((e) => e.entidade))).sort(), [initialData]);

  return (
    <div className="grid gap-4">
      <div>
        <h1 className="text-2xl font-semibold">Auditoria</h1>
        <p className="text-muted-foreground">Registro de quem fez o quê no sistema — exclusões, aprovações e mudanças de preço</p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <SearchInput
          value={busca}
          onChange={setBusca}
          placeholder="Buscar por descrição ou usuário..."
          className="max-w-sm"
        />
        <Select value={entidade} onValueChange={setEntidade}>
          <SelectTrigger className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="TODAS">Todos os registros</SelectItem>
            {entidades.map((e) => (
              <SelectItem key={e} value={e}>
                {e}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {eventos.length === 0 ? (
        <EmptyState
          icon={History}
          title="Nenhum evento registrado ainda"
          description="Ações como aprovar orçamento, mudar preço ou excluir um registro vão aparecer aqui automaticamente."
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Quando</TableHead>
              <TableHead>Usuário</TableHead>
              <TableHead>Ação</TableHead>
              <TableHead>Descrição</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {eventos.map((evento) => (
              <TableRow key={evento.id}>
                <TableCell className="text-muted-foreground whitespace-nowrap text-sm">
                  {new Date(evento.criadoEm).toLocaleString("pt-BR")}
                </TableCell>
                <TableCell className="font-medium">{evento.usuarioNome}</TableCell>
                <TableCell>
                  <StatusBadge tone={ACAO_TONE[evento.acao] ?? "neutral"}>{evento.acao}</StatusBadge>
                </TableCell>
                <TableCell>{evento.descricao}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
