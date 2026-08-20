import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { listFormasPagamento } from "@/server/services/financeiro.service";
import { FormasPagamentoClient } from "@/components/financeiro/formas-pagamento-client";

export default async function FormasPagamentoPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (!["ADMIN", "FINANCEIRO"].includes(session.papel)) redirect("/dashboard");

  const formasPagamento = await listFormasPagamento(session.empresaId);
  return <FormasPagamentoClient initialData={formasPagamento} />;
}
