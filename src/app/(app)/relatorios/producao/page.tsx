import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { relatorioProducao } from "@/server/services/relatorios.service";
import { RelatorioProducaoClient } from "@/components/relatorios/relatorio-producao-client";

export default async function RelatorioProducaoPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (!["ADMIN", "PRODUCAO"].includes(session.papel)) redirect("/dashboard");

  const dados = await relatorioProducao(session.empresaId);
  return <RelatorioProducaoClient dados={dados} />;
}
