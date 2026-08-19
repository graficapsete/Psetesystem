import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { resumoFluxoCaixa } from "@/server/services/financeiro.service";
import { FluxoCaixaClient } from "@/components/financeiro/fluxo-caixa-client";

export default async function FluxoCaixaPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (!["ADMIN", "FINANCEIRO"].includes(session.papel)) redirect("/dashboard");

  const resumo = await resumoFluxoCaixa(session.empresaId);

  return (
    <FluxoCaixaClient
      initialData={{
        ...resumo,
        lancamentos: resumo.lancamentos.map((l) => ({ ...l, data: l.data.toISOString() })),
      }}
    />
  );
}
