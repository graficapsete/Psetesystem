import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { listOrcamentos } from "@/server/services/orcamentos.service";
import { OrcamentosClient } from "@/components/orcamentos/orcamentos-client";

export default async function OrcamentosPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (!["ADMIN", "VENDEDOR"].includes(session.papel)) redirect("/dashboard");

  const orcamentos = await listOrcamentos(session.empresaId);

  return (
    <OrcamentosClient
      initialData={orcamentos.map((o) => ({
        id: o.id,
        numero: o.numero,
        versao: o.versao,
        status: o.status,
        totalCentavos: o.totalCentavos,
        criadoEm: o.criadoEm.toISOString(),
        cliente: { nome: o.cliente.nome },
        vendedor: { nome: o.vendedor.nome },
      }))}
    />
  );
}
