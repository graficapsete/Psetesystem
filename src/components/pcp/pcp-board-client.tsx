"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { KanbanBoard } from "@/components/kanban/kanban-board";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { StatusTone } from "@/components/ui/status-badge";
import type { KanbanCardData } from "@/components/kanban/types";
import { useMoverOrdemProducao, useQuadroPCP, type QuadroPCP } from "@/hooks/use-pcp";
import { formatCentavos, cn } from "@/lib/utils";

const PRIORIDADE_LABEL: Record<string, string> = {
  BAIXA: "Baixa",
  NORMAL: "",
  ALTA: "Alta",
  URGENTE: "Urgente",
};

const PRIORIDADE_TONE: Record<string, StatusTone> = {
  BAIXA: "neutral",
  NORMAL: "neutral",
  ALTA: "warning",
  URGENTE: "danger",
};

export function PcpBoardClient({ initialData }: { initialData: QuadroPCP }) {
  const { data: board = initialData } = useQuadroPCP(initialData);
  const mover = useMoverOrdemProducao();
  const router = useRouter();
  const [categoriasAtivas, setCategoriasAtivas] = useState<Set<string>>(new Set());

  const categorias = useMemo(() => {
    const set = new Set<string>();
    for (const o of board.ordensProducao) {
      for (const item of o.orcamento.itens) {
        if (item.produtoTemplate?.categoria) set.add(item.produtoTemplate.categoria);
      }
    }
    return Array.from(set).sort();
  }, [board.ordensProducao]);

  const ordensFiltradas =
    categoriasAtivas.size === 0
      ? board.ordensProducao
      : board.ordensProducao.filter((o) =>
          o.orcamento.itens.some(
            (item) => item.produtoTemplate?.categoria && categoriasAtivas.has(item.produtoTemplate.categoria),
          ),
        );

  const cards: KanbanCardData[] = ordensFiltradas.map((o) => {
    const prazoDate = o.prazoEntrega ? new Date(o.prazoEntrega) : null;
    const atrasado = prazoDate ? prazoDate < new Date() : false;

    const badges: (string | { label: string; tone: StatusTone })[] = [];
    if (PRIORIDADE_LABEL[o.prioridade]) {
      badges.push({ label: PRIORIDADE_LABEL[o.prioridade], tone: PRIORIDADE_TONE[o.prioridade] });
    }
    if (prazoDate) {
      badges.push({
        label: prazoDate.toLocaleDateString("pt-BR"),
        tone: atrasado ? "danger" : "neutral",
      });
    }
    for (const r of o.responsaveis) badges.push(r.funcionario.nome);

    return {
      id: o.id,
      columnId: o.colunaId,
      position: o.posicao,
      title: `#${o.numero} · ${o.orcamento.cliente.nome}`,
      subtitle: formatCentavos(o.orcamento.totalCentavos),
      badges,
      accentTone: atrasado ? "danger" : PRIORIDADE_TONE[o.prioridade],
    };
  });

  function toggleCategoria(categoria: string) {
    setCategoriasAtivas((prev) => {
      const next = new Set(prev);
      if (next.has(categoria)) next.delete(categoria);
      else next.add(categoria);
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

  return (
    <div className="grid gap-4">
      <div>
        <h1 className="text-2xl font-semibold">PCP — Produção</h1>
        <p className="text-muted-foreground">Arraste os cards entre as colunas para atualizar o status</p>
      </div>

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
          {categoriasAtivas.size > 0 && (
            <Button variant="ghost" size="sm" className="h-6 px-2 text-xs" onClick={() => setCategoriasAtivas(new Set())}>
              Limpar
            </Button>
          )}
        </div>
      )}

      <KanbanBoard
        id="pcp-board"
        columns={board.colunas.sort((a, b) => a.ordem - b.ordem)}
        cards={cards}
        onCardMove={handleCardMove}
        onCardClick={handleCardClick}
      />
    </div>
  );
}
