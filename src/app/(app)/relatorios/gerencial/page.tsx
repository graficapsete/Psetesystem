import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { getRelatorioGerencial } from "@/server/services/relatorio-gerencial.service";
import type { PeriodoDashboard } from "@/lib/dashboard-periodos";
import { RelatorioGerencialClient } from "@/components/relatorios/relatorio-gerencial-client";

const PERIODOS_VALIDOS: PeriodoDashboard[] = ["mes_atual", "mes_anterior", "ultimos_7", "ultimos_30", "ultimos_90"];

export default async function RelatorioGerencialPage({
  searchParams,
}: {
  searchParams: Promise<{ periodo?: string }>;
}) {
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (session.papel !== "ADMIN") redirect("/dashboard");

  const { periodo: periodoParam } = await searchParams;
  const periodo: PeriodoDashboard = PERIODOS_VALIDOS.includes(periodoParam as PeriodoDashboard)
    ? (periodoParam as PeriodoDashboard)
    : "mes_atual";

  const dados = await getRelatorioGerencial(session.empresaId, periodo);

  return <RelatorioGerencialClient dados={dados} />;
}
