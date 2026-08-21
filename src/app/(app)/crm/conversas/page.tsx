import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { listConversas } from "@/server/services/whatsapp.service";
import { ConversasClient } from "@/components/crm/conversas-client";

export default async function ConversasPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (!["ADMIN", "VENDEDOR"].includes(session.papel)) redirect("/dashboard");

  const conversas = await listConversas(session.empresaId);

  return (
    <ConversasClient
      initialData={conversas.map((c) => ({
        id: c.id,
        telefone: c.telefone,
        naoLidas: c.naoLidas,
        atualizadaEm: c.atualizadaEm.toISOString(),
        criadoEm: c.criadoEm.toISOString(),
        cliente: c.cliente,
        lead: c.lead,
        mensagens: c.mensagens.map((m) => ({
          id: m.id,
          direcao: m.direcao,
          conteudo: m.conteudo,
          autorNome: m.autorNome,
          enviadaEm: m.enviadaEm.toISOString(),
          statusEnvio: m.statusEnvio,
        })),
      }))}
    />
  );
}
