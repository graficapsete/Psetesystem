"use client";

import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { KanbanCard } from "./kanban-card";
import type { KanbanCardData, KanbanColumnData } from "./types";

export function KanbanColumn({
  column,
  cards,
  onCardClick,
}: {
  column: KanbanColumnData;
  cards: KanbanCardData[];
  onCardClick?: (card: KanbanCardData) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id, data: { columnId: column.id } });
  const excedeuLimite = !!column.wipLimit && cards.length > column.wipLimit;

  return (
    <div className="flex w-72 shrink-0 flex-col rounded-lg border bg-muted/30">
      <div className="flex items-center justify-between border-b px-3 py-2">
        <span className="text-sm font-semibold">{column.nome}</span>
        <Badge variant={excedeuLimite ? "destructive" : "outline"}>
          {cards.length}
          {column.wipLimit ? `/${column.wipLimit}` : ""}
        </Badge>
      </div>
      <div
        ref={setNodeRef}
        className={cn(
          "flex min-h-24 flex-1 flex-col gap-2 p-2 transition-colors",
          isOver && "bg-accent/60",
        )}
      >
        <SortableContext items={cards.map((c) => c.id)} strategy={verticalListSortingStrategy}>
          {cards.map((card) => (
            <KanbanCard key={card.id} card={card} onClick={() => onCardClick?.(card)} />
          ))}
        </SortableContext>
      </div>
    </div>
  );
}
