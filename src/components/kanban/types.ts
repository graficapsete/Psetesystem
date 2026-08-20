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
  /** URL de uma imagem de capa (prévia da arte) exibida no topo do card, estilo Trello. */
  imageUrl?: string | null
  /** Rótulos coloridos (tipo de produto etc.) exibidos como pills acima do título. */
  tags?: string[]
  /** Prazo de entrega, exibido como pill com ícone de calendário — destacado em vermelho se atrasado. */
  dueDate?: { label: string; overdue?: boolean } | null
  /** Aceita string simples (tom neutro) ou { label, tone } para destacar prioridade/responsáveis. */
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
