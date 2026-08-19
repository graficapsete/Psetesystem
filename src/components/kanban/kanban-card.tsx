"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { KanbanCardData } from "./types";

export function KanbanCard({ card, onClick }: { card: KanbanCardData; onClick?: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: card.id,
    data: { columnId: card.columnId },
  });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      {...attributes}
      {...listeners}
      onClick={onClick}
      className={cn(
        "bg-card grid cursor-grab gap-1 rounded-md border p-3 text-sm shadow-sm active:cursor-grabbing",
        isDragging && "opacity-40",
      )}
    >
      <div className="font-medium">{card.title}</div>
      {card.subtitle && <div className="text-muted-foreground text-xs">{card.subtitle}</div>}
      {card.badges && card.badges.length > 0 && (
        <div className="mt-1 flex flex-wrap gap-1">
          {card.badges.map((b) => (
            <Badge key={b} variant="secondary" className="text-[10px]">
              {b}
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
