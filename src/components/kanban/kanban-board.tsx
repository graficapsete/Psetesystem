"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { Button } from "@/components/ui/button";
import { KanbanColumn } from "./kanban-column";
import { KanbanCard } from "./kanban-card";
import type { KanbanCardData, KanbanColumnData } from "./types";

/**
 * Quadro Kanban genérico — reusado no PCP (Fase 5) e no CRM (Fase 8).
 * Recebe colunas e cards já no formato genérico; quem usa o componente
 * (page/hook específico do domínio) faz o mapeamento de/para o modelo de
 * dados real (OrdemProducao, Oportunidade etc).
 */
export function KanbanBoard({
  id,
  columns,
  cards,
  onCardMove,
  onCardClick,
  onEditColumn,
  onAddColumn,
}: {
  /** ID estável do DndContext — evita mismatch de hidratação no aria-describedby gerado pelo dnd-kit. */
  id: string;
  columns: KanbanColumnData[];
  cards: KanbanCardData[];
  onCardMove: (cardId: string, toColumnId: string, toPosition: number) => void;
  onCardClick?: (card: KanbanCardData) => void;
  /** Opcionais — quando informados, habilitam gerenciamento de colunas (editar/adicionar). */
  onEditColumn?: (column: KanbanColumnData) => void;
  onAddColumn?: () => void;
}) {
  const [activeCard, setActiveCard] = useState<KanbanCardData | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

  const cardsPorColuna = (columnId: string) =>
    cards.filter((c) => c.columnId === columnId).sort((a, b) => a.position - b.position);

  function handleDragStart(event: DragStartEvent) {
    const card = cards.find((c) => c.id === event.active.id);
    setActiveCard(card ?? null);
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveCard(null);
    const { active, over } = event;
    if (!over) return;

    const activeCardData = cards.find((c) => c.id === active.id);
    if (!activeCardData) return;

    const overColumn = columns.find((c) => c.id === over.id);
    const overCard = cards.find((c) => c.id === over.id);
    const toColumnId = overColumn?.id ?? overCard?.columnId ?? activeCardData.columnId;

    const destino = cardsPorColuna(toColumnId).filter((c) => c.id !== activeCardData.id);
    let toPosition = destino.length;
    if (overCard) {
      const idx = destino.findIndex((c) => c.id === overCard.id);
      if (idx !== -1) toPosition = idx;
    }

    if (toColumnId === activeCardData.columnId && toPosition === activeCardData.position) return;

    onCardMove(activeCardData.id, toColumnId, toPosition);
  }

  return (
    <DndContext
      id={id}
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex gap-3 overflow-x-auto pb-4">
        {columns.map((column) => (
          <KanbanColumn
            key={column.id}
            column={column}
            cards={cardsPorColuna(column.id)}
            onCardClick={onCardClick}
            onEditColumn={onEditColumn}
          />
        ))}
        {onAddColumn && (
          <Button
            type="button"
            variant="outline"
            className="h-10 w-40 shrink-0 self-start border-dashed"
            onClick={onAddColumn}
          >
            <Plus className="size-3.5" />
            Nova coluna
          </Button>
        )}
      </div>
      <DragOverlay>{activeCard && <KanbanCard card={activeCard} />}</DragOverlay>
    </DndContext>
  );
}
