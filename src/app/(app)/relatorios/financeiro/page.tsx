import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { relatorioFinanceiro } from "@/server/services/relatorios.service";
import { RelatorioFinanceiroClient } from "@/components/relatorios/relatorio-financeiro-client";

export default async function RelatorioFinanceiroPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (!["ADMIN", "FINANCEIRO"].includes(session.papel)) redirect("/dashboard");

  const dados = await relatorioFinanceiro(session.empresaId);

  return (
    <RelatorioFinanceiroClient
      dados={{
        ...dados,
        inadimplencia: {
          ...dados.inadimplencia,
          contas: dados.inadimplencia.contas.map((c) => ({
            descricao: c.descricao,
            cliente: c.cliente.nome,
            valorCentavos: c.valorCentavos,
            dataVencimento: c.dataVencimento.toISOString(),
          })),
        },
        contasPagarAtrasadas: {
          ...dados.contasPagarAtrasadas,
          contas: dados.contasPagarAtrasadas.contas.map((c) => ({
            descricao: c.descricao,
            fornecedor: c.fornecedor?.nome ?? "—",
            valorCentavos: c.valorCentavos,
            dataVencimento: c.dataVencimento.toISOString(),
          })),
        },
      }}
    />
  );
}
