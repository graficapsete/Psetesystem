"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { LayoutGrid, List, Eye, Layers } from "lucide-react";
import { KanbanBoard } from "@/components/kanban/kanban-board";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/ui/search-input";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge, type StatusTone } from "@/components/ui/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { KanbanCardData, KanbanColumnData } from "@/components/kanban/types";
import { useMoverOrdemProducao, useQuadroPCP, type QuadroPCP, type KanbanColunaItem } from "@/hooks/use-pcp";
import { ColunaFormDialog } from "@/components/pcp/coluna-form-dialog";
import { formatCentavos, cn } from "@/lib/utils";

const PRIORIDADE_LABEL: Record<string, string> = {
  BAIXA: "Baixa",
  NORMAL: "",
  ALTA: "Alta",
  URGENTE: "Urgente",
};

const PRIORIDADE_FILTRO_LABEL: Record<string, string> = {
  BAIXA: "Baixa",
  NORMAL: "Normal",
  ALTA: "Alta",
  URGENTE: "Urgente",
};

const PRIORIDADE_TONE: Record<string, StatusTone> = {
  BAIXA: "neutral",
  NORMAL: "neutral",
  ALTA: "warning",
  URGENTE: "danger",
};

// Mesma paleta/hash usada nas tags de capa do card do quadro — mantém a cor
// de cada categoria consistente entre a visão de quadro e a de lista.
const TAG_PALETTE = [
  "bg-emerald-500 text-white",
  "bg-blue-500 text-white",
  "bg-amber-500 text-white",
  "bg-rose-500 text-white",
  "bg-violet-500 text-white",
  "bg-cyan-500 text-white",
  "bg-orange-500 text-white",
  "bg-pink-500 text-white",
];

function corDaTag(label: string): string {
  let hash = 0;
  for (let i = 0; i < label.length; i++) hash = (hash * 31 + label.charCodeAt(i)) >>> 0;
  return TAG_PALETTE[hash % TAG_PALETTE.length];
}

export function PcpBoardClient({ initialData }: { initialData: QuadroPCP }) {
  const { data: board = initialData } = useQuadroPCP(initialData);
  const mover = useMoverOrdemProducao();
  const router = useRouter();
  const [visualizacao, setVisualizacao] = useState<"quadro" | "lista">("quadro");
  const [busca, setBusca] = useState("");
  const [categoriasAtivas, setCategoriasAtivas] = useState<Set<string>>(new Set());
  const [prioridadesAtivas, setPrioridadesAtivas] = useState<Set<string>>(new Set());
  const [colunaDialog, setColunaDialog] = useState<{ open: boolean; coluna: KanbanColunaItem | null }>({
    open: false,
    coluna: null,
  });

  const categorias = useMemo(() => {
    const set = new Set<string>();
    for (const o of board.ordensProducao) {
      for (const item of o.orcamento.itens) {
        if (item.produtoTemplate?.categoria) set.add(item.produtoTemplate.categoria);
      }
    }
    return Array.from(set).sort();
  }, [board.ordensProducao]);

  const ordensFiltradas = board.ordensProducao.filter((o) => {
    if (categoriasAtivas.size > 0) {
      const bate = o.orcamento.itens.some(
        (item) => item.produtoTemplate?.categoria && categoriasAtivas.has(item.produtoTemplate.categoria),
      );
      if (!bate) return false;
    }
    if (prioridadesAtivas.size > 0 && !prioridadesAtivas.has(o.prioridade)) return false;
    return true;
  });

  function tagsDoItem(o: (typeof ordensFiltradas)[number]): string[] {
    return Array.from(
      new Set(
        o.orcamento.itens
          .map((item) => item.produtoTemplate?.categoria || item.produtoTemplate?.nome)
          .filter((v): v is string => !!v),
      ),
    );
  }

  const cards: KanbanCardData[] = ordensFiltradas.map((o) => {
    const prazoDate = o.prazoEntrega ? new Date(o.prazoEntrega) : null;
    const atrasado = prazoDate ? prazoDate < new Date() : false;

    const badges: (string | { label: string; tone: StatusTone })[] = [];
    if (PRIORIDADE_LABEL[o.prioridade]) {
      badges.push({ label: PRIORIDADE_LABEL[o.prioridade], tone: PRIORIDADE_TONE[o.prioridade] });
    }
    for (const r of o.responsaveis) badges.push(r.funcionario.nome);

    const arquivoCapa = o.arquivos[0];

    return {
      id: o.id,
      columnId: o.colunaId,
      position: o.posicao,
      title: `#${o.numero} · ${o.orcamento.cliente.nome}`,
      subtitle: formatCentavos(o.orcamento.totalCentavos),
      imageUrl: arquivoCapa ? `/api/pcp/ordens/${o.id}/arquivos/${arquivoCapa.id}` : null,
      tags: tagsDoItem(o),
      dueDate: prazoDate ? { label: prazoDate.toLocaleDateString("pt-BR"), overdue: atrasado } : null,
      badges,
      accentTone: atrasado ? "danger" : PRIORIDADE_TONE[o.prioridade],
    };
  });

  const colunasPorId = useMemo(() => new Map(board.colunas.map((c) => [c.id, c.nome])), [board.colunas]);

  const ordensParaLista = useMemo(() => {
    const termo = busca.trim().toLowerCase().replace(/^#/, "");
    const filtradas = termo
      ? ordensFiltradas.filter(
          (o) => String(o.numero).includes(termo) || o.orcamento.cliente.nome.toLowerCase().includes(termo),
        )
      : ordensFiltradas;
    return [...filtradas].sort((a, b) => {
      if (!a.prazoEntrega && !b.prazoEntrega) return 0;
      if (!a.prazoEntrega) return 1;
      if (!b.prazoEntrega) return -1;
      return new Date(a.prazoEntrega).getTime() - new Date(b.prazoEntrega).getTime();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ordensFiltradas, busca]);

  function toggleCategoria(categoria: string) {
    setCategoriasAtivas((prev) => {
      const next = new Set(prev);
      if (next.has(categoria)) next.delete(categoria);
      else next.add(categoria);
      return next;
    });
  }

  function togglePrioridade(prioridade: string) {
    setPrioridadesAtivas((prev) => {
      const next = new Set(prev);
      if (next.has(prioridade)) next.delete(prioridade);
      else next.add(prioridade);
      return next;
    });
  }

  function handleCardClick(card: { id: string }) {
    router.push(`/pcp/ordens/${card.id}`);
  }

  async function handleCardMove(cardId: string, toColumnId: string, toPosition: number) {
    try {
      await mover.mutateAsync({ id: cardId, colunaId: toColumnId, posicao: toPosition });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao mover card");
    }
  }

  function abrirNovaColuna() {
    setColunaDialog({ open: true, coluna: null });
  }

  function editarColuna(column: KanbanColumnData) {
    const coluna = board.colunas.find((c) => c.id === column.id) ?? null;
    setColunaDialog({ open: true, coluna });
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">PCP — Produção</h1>
          <p className="text-muted-foreground">
            {visualizacao === "quadro" ? "Arraste os cards entre as colunas para atualizar o status" : "Todas as ordens de produção em uma lista"}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <div className="bg-muted flex items-center gap-0.5 rounded-lg p-0.5">
            <Button
              type="button"
              variant={visualizacao === "quadro" ? "default" : "ghost"}
              size="sm"
              className="h-7 px-2.5"
              onClick={() => setVisualizacao("quadro")}
            >
              <LayoutGrid className="size-3.5" />
              Quadro
            </Button>
            <Button
              type="button"
              variant={visualizacao === "lista" ? "default" : "ghost"}
              size="sm"
              className="h-7 px-2.5"
              onClick={() => setVisualizacao("lista")}
            >
              <List className="size-3.5" />
              Lista
            </Button>
          </div>
          <Button type="button" variant="outline" size="sm" className="h-7 px-2.5" asChild>
            <Link href="/pcp/bobinas">
              <Layers className="size-3.5" />
              Bobinas
            </Link>
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {categorias.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-muted-foreground text-xs font-medium">Categoria:</span>
            {categorias.map((categoria) => (
              <Badge
                key={categoria}
                variant={categoriasAtivas.has(categoria) ? "default" : "outline"}
                className={cn("cursor-pointer select-none", !categoriasAtivas.has(categoria) && "hover:bg-muted")}
                onClick={() => toggleCategoria(categoria)}
              >
                {categoria}
              </Badge>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-muted-foreground text-xs font-medium">Prioridade:</span>
          {Object.entries(PRIORIDADE_FILTRO_LABEL).map(([valor, label]) => {
            const ativa = prioridadesAtivas.has(valor);
            return (
              <button
                key={valor}
                type="button"
                onClick={() => togglePrioridade(valor)}
                className={cn(
                  "rounded-full transition-opacity",
                  prioridadesAtivas.size > 0 && !ativa && "opacity-40 hover:opacity-70",
                )}
              >
                <StatusBadge tone={PRIORIDADE_TONE[valor]}>{label}</StatusBadge>
              </button>
            );
          })}
        </div>

        {(categoriasAtivas.size > 0 || prioridadesAtivas.size > 0) && (
          <Button
            variant="ghost"
            size="sm"
            className="h-6 px-2 text-xs"
            onClick={() => {
              setCategoriasAtivas(new Set());
              setPrioridadesAtivas(new Set());
            }}
          >
            Limpar filtros
          </Button>
        )}

        {visualizacao === "lista" && (
          <SearchInput
            value={busca}
            onChange={setBusca}
            placeholder="Buscar por número ou cliente..."
            className="ml-auto max-w-xs"
          />
        )}
      </div>

      {visualizacao === "quadro" ? (
        <KanbanBoard
          id="pcp-board"
          columns={board.colunas.sort((a, b) => a.ordem - b.ordem)}
          cards={cards}
          onCardMove={handleCardMove}
          onCardClick={handleCardClick}
          onEditColumn={editarColuna}
          onAddColumn={abrirNovaColuna}
        />
      ) : ordensParaLista.length === 0 ? (
        <EmptyState
          icon={List}
          title="Nenhuma ordem de produção encontrada"
          description="Ajuste a busca ou os filtros para ver outros resultados."
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>OS / Cliente</TableHead>
              <TableHead>Etapa</TableHead>
              <TableHead>Categoria</TableHead>
              <TableHead>Prioridade</TableHead>
              <TableHead>Prazo</TableHead>
              <TableHead>Responsáveis</TableHead>
              <TableHead>Valor</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ordensParaLista.map((o) => {
              const prazoDate = o.prazoEntrega ? new Date(o.prazoEntrega) : null;
              const atrasado = prazoDate ? prazoDate < new Date() : false;
              const tags = tagsDoItem(o);
              return (
                <TableRow
                  key={o.id}
                  className="cursor-pointer"
                  onClick={() => router.push(`/pcp/ordens/${o.id}`)}
                >
                  <TableCell className="font-medium">
                    #{o.numero} · {o.orcamento.cliente.nome}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{colunasPorId.get(o.colunaId) ?? "—"}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {tags.length === 0 && <span className="text-muted-foreground">—</span>}
                      {tags.map((tag) => (
                        <span key={tag} className={cn("rounded px-1.5 py-0.5 text-[10px] font-semibold", corDaTag(tag))}>
                          {tag}
                        </span>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    {PRIORIDADE_LABEL[o.prioridade] ? (
                      <StatusBadge tone={PRIORIDADE_TONE[o.prioridade]}>{PRIORIDADE_LABEL[o.prioridade]}</StatusBadge>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className={atrasado ? "text-destructive font-medium" : undefined}>
                    {prazoDate ? prazoDate.toLocaleDateString("pt-BR") : "—"}
                  </TableCell>
                  <TableCell>
                    {o.responsaveis.length > 0 ? o.responsaveis.map((r) => r.funcionario.nome).join(", ") : "—"}
                  </TableCell>
                  <TableCell>{formatCentavos(o.orcamento.totalCentavos)}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm" asChild onClick={(e) => e.stopPropagation()}>
                      <Link href={`/pcp/ordens/${o.id}`}>
                        <Eye className="size-3.5" />
                        Ver
                      </Link>
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}

      <ColunaFormDialog
        coluna={colunaDialog.coluna}
        open={colunaDialog.open}
        onOpenChange={(open) => setColunaDialog((s) => ({ ...s, open }))}
      />
    </div>
  );
}
