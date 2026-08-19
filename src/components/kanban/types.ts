import type { StatusTone } from "@/components/ui/status-badge"

export interface KanbanCardBadge {
  label: string
  tone?: StatusTone
}

export interface KanbanCardData {
  id: string
  columnId: string
  position: number
  title: string
  subtitle?: string
  /** Aceita string simples (tom neutro) ou { label, tone } para destacar prioridade/prazo. */
  badges?: (string | KanbanCardBadge)[]
  /** Cor da borda esquerda do card — usada para prioridade ficar visível sem precisar ler o texto. */
  accentTone?: StatusTone
}

export interface KanbanColumnData {
  id: string
  nome: string
  cor?: string | null
  wipLimit?: number | null
}
