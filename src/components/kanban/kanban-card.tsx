"use client";

import { Calendar } from "lucide-react";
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

// Paleta de rótulos coloridos (estilo Trello) — a cor de cada tag é escolhida
// por hash do texto, então a mesma categoria sempre cai na mesma cor entre
// os cards, sem precisar de um cadastro de cores por categoria.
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
        "bg-card grid cursor-grab overflow-hidden rounded-md border border-l-4 text-sm shadow-sm transition-shadow active:cursor-grabbing hover:shadow-md",
        ACCENT_BORDER_CLASSES[card.accentTone ?? "neutral"],
        isDragging && "opacity-40",
      )}
    >
      {card.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={card.imageUrl} alt="" className="bg-muted h-24 w-full object-cover" loading="lazy" draggable={false} />
      )}
      <div className="grid gap-1 p-3">
        {card.tags && card.tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {card.tags.map((tag) => (
              <span key={tag} className={cn("rounded px-1.5 py-0.5 text-[10px] font-semibold", corDaTag(tag))}>
                {tag}
              </span>
            ))}
          </div>
        )}
        <div className="font-medium">{card.title}</div>
        {card.subtitle && <div className="text-muted-foreground text-xs">{card.subtitle}</div>}
        {(card.dueDate || (card.badges && card.badges.length > 0)) && (
          <div className="mt-1 flex flex-wrap items-center gap-1">
            {card.dueDate && (
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-medium",
                  card.dueDate.overdue
                    ? "bg-red-500/10 text-red-700 dark:text-red-400"
                    : "bg-muted text-muted-foreground",
                )}
              >
                <Calendar className="size-3" />
                {card.dueDate.label}
              </span>
            )}
            {card.badges?.map((b, i) => {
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
    </div>
  );
}
