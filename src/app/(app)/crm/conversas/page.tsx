import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { listConversas } from "@/server/services/whatsapp.service";
import { getFuncionarioIdDoUsuario } from "@/server/services/pcp.service";
import { ConversasClient } from "@/components/crm/conversas-client";

export default async function ConversasPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (!["ADMIN", "VENDEDOR"].includes(session.papel)) redirect("/dashboard");

  const [conversas, meuFuncionarioId] = await Promise.all([
    listConversas(session.empresaId),
    getFuncionarioIdDoUsuario(session.empresaId, session.usuario.id),
  ]);

  return (
    <ConversasClient
      meuFuncionarioId={meuFuncionarioId}
      souAdmin={session.papel === "ADMIN"}
      initialData={conversas.map((c) => ({
        id: c.id,
        telefone: c.telefone,
        tipo: c.tipo,
        nomeContato: c.nomeContato,
        naoLidas: c.naoLidas,
        atualizadaEm: c.atualizadaEm.toISOString(),
        criadoEm: c.criadoEm.toISOString(),
        cliente: c.cliente,
        lead: c.lead,
        atendidoPor: c.atendidoPor,
        mensagens: c.mensagens.map((m) => ({
          id: m.id,
          direcao: m.direcao,
          conteudo: m.conteudo,
          autorNome: m.autorNome,
          interna: m.interna,
          midiaUrl: m.midiaUrl,
          midiaTipo: m.midiaTipo,
          midiaNomeArquivo: m.midiaNomeArquivo,
          midiaMimeType: m.midiaMimeType,
          midiaTamanhoBytes: m.midiaTamanhoBytes,
          enviadaEm: m.enviadaEm.toISOString(),
          statusEnvio: m.statusEnvio,
        })),
      }))}
    />
  );
}
