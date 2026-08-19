import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { listContasPagar, listFornecedores } from "@/server/services/financeiro.service";
import { ContasPagarClient } from "@/components/financeiro/contas-pagar-client";

export default async function ContasPagarPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (!["ADMIN", "FINANCEIRO"].includes(session.papel)) redirect("/dashboard");

  const [contas, fornecedores] = await Promise.all([
    listContasPagar(session.empresaId),
    listFornecedores(session.empresaId),
  ]);

  return (
    <ContasPagarClient
      initialData={contas.map((c) => ({
        ...c,
        dataVencimento: c.dataVencimento.toISOString(),
        dataPagamento: c.dataPagamento ? c.dataPagamento.toISOString() : null,
      }))}
      fornecedores={fornecedores.filter((f) => f.ativo).map((f) => ({ id: f.id, nome: f.nome }))}
    />
  );
}
