/** Dados puros (sem Prisma) — pode ser importado tanto por client components quanto pelo dashboard.service.ts. */
export type PeriodoDashboard = "mes_atual" | "mes_anterior" | "ultimos_7" | "ultimos_30" | "ultimos_90";

export const PERIODO_LABEL: Record<PeriodoDashboard, string> = {
  mes_atual: "Mês atual",
  mes_anterior: "Mês anterior",
  ultimos_7: "Últimos 7 dias",
  ultimos_30: "Últimos 30 dias",
  ultimos_90: "Últimos 90 dias",
};
