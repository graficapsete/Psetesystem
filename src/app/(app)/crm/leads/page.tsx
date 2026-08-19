import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { listLeads } from "@/server/services/crm.service";
import { LeadsClient } from "@/components/crm/leads-client";

export default async function LeadsPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (!["ADMIN", "VENDEDOR"].includes(session.papel)) redirect("/dashboard");

  const leads = await listLeads(session.empresaId);

  return (
    <LeadsClient
      initialData={leads.map((l) => ({
        id: l.id,
        nome: l.nome,
        telefone: l.telefone,
        email: l.email,
        origem: l.origem,
        criadoEm: l.criadoEm.toISOString(),
        oportunidades: l.oportunidades,
      }))}
    />
  );
}
