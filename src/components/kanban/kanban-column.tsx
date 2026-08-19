"use client";

import { Settings2 } from "lucide-react";
import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { KanbanCard } from "./kanban-card";
import type { KanbanCardData, KanbanColumnData } from "./types";

export function KanbanColumn({
  column,
  cards,
  onCardClick,
  onEditColumn,
}: {
  column: KanbanColumnData;
  cards: KanbanCardData[];
  onCardClick?: (card: KanbanCardData) => void;
  /** Opcional — quando informado, mostra um botão de configurações no cabeçalho da coluna. */
  onEditColumn?: (column: KanbanColumnData) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id, data: { columnId: column.id } });
  const excedeuLimite = !!column.wipLimit && cards.length > column.wipLimit;

  return (
    <div
      className="flex w-72 shrink-0 flex-col rounded-lg border-t-4 border bg-muted/30"
      style={{ borderTopColor: column.cor || "transparent" }}
    >
      <div className="group/header flex items-center justify-between gap-1 border-b px-3 py-2">
        <span className="truncate text-sm font-semibold">{column.nome}</span>
        <div className="flex shrink-0 items-center gap-1">
          <Badge variant={excedeuLimite ? "destructive" : "outline"}>
            {cards.length}
            {column.wipLimit ? `/${column.wipLimit}` : ""}
          </Badge>
          {onEditColumn && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="text-muted-foreground size-6 opacity-0 transition-opacity group-hover/header:opacity-100"
              onClick={() => onEditColumn(column)}
              title="Editar coluna"
            >
              <Settings2 className="size-3.5" />
            </Button>
          )}
        </div>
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
