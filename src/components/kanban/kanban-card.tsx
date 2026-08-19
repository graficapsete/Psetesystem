"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { StatusBadge, type StatusTone } from "@/components/ui/status-badge";
import { cn } from "@/lib/utils";
import type { KanbanCardData } from "./types";

const ACCENT_BORDER_CLASSES: Record<StatusTone, string> = {
  success: "border-l-emerald-500",
  warning: "border-l-amber-500",
  danger: "border-l-red-500",
  info: "border-l-blue-500",
  neutral: "border-l-transparent",
};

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
        "bg-card grid cursor-grab gap-1 rounded-md border border-l-4 p-3 text-sm shadow-sm transition-shadow active:cursor-grabbing hover:shadow-md",
        ACCENT_BORDER_CLASSES[card.accentTone ?? "neutral"],
        isDragging && "opacity-40",
      )}
    >
      <div className="font-medium">{card.title}</div>
      {card.subtitle && <div className="text-muted-foreground text-xs">{card.subtitle}</div>}
      {card.badges && card.badges.length > 0 && (
        <div className="mt-1 flex flex-wrap gap-1">
          {card.badges.map((b, i) => {
            const badge = typeof b === "string" ? { label: b, tone: "neutral" as StatusTone } : b;
            return (
              <StatusBadge key={`${badge.label}-${i}`} tone={badge.tone ?? "neutral"} className="text-[10px]">
                {badge.label}
              </StatusBadge>
            );
          })}
        </div>
      )}
    </div>
  );
}
