import type { StatusTone } from "@/components/ui/status-badge"

/** Fonte única de verdade para label + cor semântica do status de orçamento — usado na lista e no detalhe. */
export const ORCAMENTO_STATUS_LABEL: Record<string, string> = {
  RASCUNHO: "Rascunho",
  ENVIADO: "Enviado",
  APROVADO: "Aprovado",
  REJEITADO: "Rejeitado",
  EXPIRADO: "Expirado",
  CONVERTIDO: "Convertido",
}

export const ORCAMENTO_STATUS_TONE: Record<string, StatusTone> = {
  RASCUNHO: "neutral",
  ENVIADO: "info",
  APROVADO: "success",
  REJEITADO: "danger",
  EXPIRADO: "warning",
  CONVERTIDO: "success",
}
