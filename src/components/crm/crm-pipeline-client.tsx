"use client";

import { useState } from "react";
import { toast } from "sonner";
import { KanbanBoard } from "@/components/kanban/kanban-board";
import type { KanbanCardData } from "@/components/kanban/types";
import { useMoverOportunidade, usePipelineCRM, type PipelineCRM } from "@/hooks/use-crm";
import { formatCentavos } from "@/lib/utils";
import { OportunidadeDetalheDialog } from "@/components/crm/oportunidade-detalhe-dialog";

export function CrmPipelineClient({ initialData }: { initialData: PipelineCRM }) {
  const { data: board = initialData } = usePipelineCRM(initialData);
  const mover = useMoverOportunidade();
  const [oportunidadeAberta, setOportunidadeAberta] = useState<string | null>(null);

  const cards: KanbanCardData[] = board.oportunidades.map((o) => ({
    id: o.id,
    columnId: o.colunaId,
    position: o.posicao,
    title: o.titulo,
    subtitle: o.lead.nome,
    badges: [
      o.valorEstimadoCentavos ? formatCentavos(o.valorEstimadoCentavos) : "",
      o.vendedor?.nome ?? "",
    ].filter(Boolean),
  }));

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
        <h1 className="text-2xl font-semibold">CRM — Pipeline de Vendas</h1>
        <p className="text-muted-foreground">Arraste os cards entre as colunas para atualizar o estágio</p>
      </div>
      <KanbanBoard
        id="crm-board"
        columns={board.colunas.sort((a, b) => a.ordem - b.ordem)}
        cards={cards}
        onCardMove={handleCardMove}
        onCardClick={(card) => setOportunidadeAberta(card.id)}
      />
      <OportunidadeDetalheDialog
        oportunidadeId={oportunidadeAberta}
        onOpenChange={(open) => !open && setOportunidadeAberta(null)}
      />
    </div>
  );
}
