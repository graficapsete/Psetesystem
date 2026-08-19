import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { relatorioVendas } from "@/server/services/relatorios.service";
import { RelatorioVendasClient } from "@/components/relatorios/relatorio-vendas-client";

export default async function RelatorioVendasPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (!["ADMIN", "VENDEDOR"].includes(session.papel)) redirect("/dashboard");

  const dados = await relatorioVendas(session.empresaId);
  return <RelatorioVendasClient dados={dados} />;
}
