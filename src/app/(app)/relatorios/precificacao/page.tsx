import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { relatorioPrecificacao } from "@/server/services/relatorios.service";
import { RelatorioPrecificacaoClient } from "@/components/relatorios/relatorio-precificacao-client";

export default async function RelatorioPrecificacaoPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (session.papel !== "ADMIN") redirect("/dashboard");

  const dados = await relatorioPrecificacao(session.empresaId);
  return <RelatorioPrecificacaoClient dados={dados} />;
}
