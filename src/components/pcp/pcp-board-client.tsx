"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { KanbanBoard } from "@/components/kanban/kanban-board";
import type { KanbanCardData } from "@/components/kanban/types";
import { useMoverOrdemProducao, useQuadroPCP, type QuadroPCP } from "@/hooks/use-pcp";
import { formatCentavos } from "@/lib/utils";

const PRIORIDADE_LABEL: Record<string, string> = {
  BAIXA: "Baixa",
  NORMAL: "",
  ALTA: "Alta",
  URGENTE: "Urgente",
};

export function PcpBoardClient({ initialData }: { initialData: QuadroPCP }) {
  const { data: board = initialData } = useQuadroPCP(initialData);
  const mover = useMoverOrdemProducao();
  const router = useRouter();

  const cards: KanbanCardData[] = board.ordensProducao.map((o) => ({
    id: o.id,
    columnId: o.colunaId,
    position: o.posicao,
    title: `#${o.numero} · ${o.orcamento.cliente.nome}`,
    subtitle: formatCentavos(o.orcamento.totalCentavos),
    badges: [
      PRIORIDADE_LABEL[o.prioridade],
      o.prazoEntrega ? new Date(o.prazoEntrega).toLocaleDateString("pt-BR") : "",
      ...o.responsaveis.map((r) => r.funcionario.nome),
    ].filter(Boolean),
  }));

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
