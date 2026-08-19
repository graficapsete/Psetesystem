import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { getDashboard } from "@/server/services/dashboard.service";
import { DashboardClient } from "@/components/dashboard/dashboard-client";

export default async function DashboardPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");

  const dados = await getDashboard(session.empresaId);

  return (
    <DashboardClient
      usuarioNome={session.usuario.nome}
      empresaNome={session.empresaNome}
      papel={session.papel}
      dados={dados}
    />
  );
}
