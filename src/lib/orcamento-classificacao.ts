import type { StatusTone } from "@/components/ui/status-badge";

/** Fonte única de verdade para label + cor semântica da classificação (temperatura) do orçamento. */
export const CLASSIFICACAO_LABEL: Record<string, string> = {
  SEM_CLASSIFICACAO: "Sem classificação",
  APENAS_COTACAO: "Apenas cotação",
  FRIO: "Frio",
  MORNO: "Morno",
  QUENTE: "Quente",
  PREVISAO_FECHAMENTO_RAPIDO: "Previsão de fechamento rápido",
};

export const CLASSIFICACAO_TONE: Record<string, StatusTone> = {
  SEM_CLASSIFICACAO: "neutral",
  APENAS_COTACAO: "info",
  FRIO: "info",
  MORNO: "warning",
  QUENTE: "danger",
  PREVISAO_FECHAMENTO_RAPIDO: "success",
};

export const TIPO_EVENTO_LABEL: Record<string, string> = {
  LIGACAO: "Ligação",
  REUNIAO: "Reunião",
  EMAIL: "E-mail",
  WHATSAPP: "WhatsApp",
  NOTA: "Nota",
};
