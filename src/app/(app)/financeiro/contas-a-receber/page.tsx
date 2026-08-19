import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { listContasReceber } from "@/server/services/financeiro.service";
import { ContasReceberClient } from "@/components/financeiro/contas-receber-client";

export default async function ContasReceberPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (!["ADMIN", "FINANCEIRO"].includes(session.papel)) redirect("/dashboard");

  const contas = await listContasReceber(session.empresaId);

  return (
    <ContasReceberClient
      initialData={contas.map((c) => ({
        ...c,
        dataVencimento: c.dataVencimento.toISOString(),
        dataRecebimento: c.dataRecebimento ? c.dataRecebimento.toISOString() : null,
      }))}
    />
  );
}
