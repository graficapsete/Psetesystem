import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { listNotasFiscais } from "@/server/services/notas-fiscais.service";
import { listOrcamentos } from "@/server/services/orcamentos.service";
import { NotasFiscaisClient } from "@/components/notas-fiscais/notas-fiscais-client";

export default async function NotasFiscaisPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (!["ADMIN", "FINANCEIRO", "VENDEDOR"].includes(session.papel)) redirect("/dashboard");

  const [notas, orcamentos] = await Promise.all([
    listNotasFiscais(session.empresaId),
    listOrcamentos(session.empresaId),
  ]);

  return (
    <NotasFiscaisClient
      initialData={notas.map((n) => ({
        ...n,
        dataEmissao: n.dataEmissao.toISOString(),
        criadoEm: n.criadoEm.toISOString(),
      }))}
      orcamentos={orcamentos
        .filter((o) => o.status === "APROVADO")
        .map((o) => ({ id: o.id, numero: o.numero, cliente: o.cliente, totalCentavos: o.totalCentavos }))}
    />
  );
}
