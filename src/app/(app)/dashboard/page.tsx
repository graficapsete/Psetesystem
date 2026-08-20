import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { getDashboard } from "@/server/services/dashboard.service";
import type { PeriodoDashboard } from "@/lib/dashboard-periodos";
import { DashboardClient } from "@/components/dashboard/dashboard-client";

const PERIODOS_VALIDOS: PeriodoDashboard[] = ["mes_atual", "mes_anterior", "ultimos_7", "ultimos_30", "ultimos_90"];

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ periodo?: string }>;
}) {
  const session = await getSessionContext();
  if (!session) redirect("/login");

  const { periodo: periodoParam } = await searchParams;
  const periodo: PeriodoDashboard = PERIODOS_VALIDOS.includes(periodoParam as PeriodoDashboard)
    ? (periodoParam as PeriodoDashboard)
    : "mes_atual";

  const dados = await getDashboard(session.empresaId, periodo);

  return (
    <DashboardClient
      usuarioNome={session.usuario.nome}
      empresaNome={session.empresaNome}
      papel={session.papel}
      dados={dados}
    />
  );
}
