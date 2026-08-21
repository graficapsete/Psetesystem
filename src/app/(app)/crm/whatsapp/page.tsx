import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { getConfiguracaoWhatsApp } from "@/server/services/whatsapp.service";
import { WhatsAppConfigClient } from "@/components/crm/whatsapp-config-client";

export default async function WhatsAppConfigPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (session.papel !== "ADMIN") redirect("/dashboard");

  const config = await getConfiguracaoWhatsApp(session.empresaId);

  return (
    <WhatsAppConfigClient
      initialData={{
        id: config.id,
        evolutionApiUrl: config.evolutionApiUrl,
        evolutionApiKey: config.evolutionApiKey,
        instanceName: config.instanceName,
        numeroConectado: config.numeroConectado,
        status: config.status,
        webhookToken: config.webhookToken,
        chatbotAtivo: config.chatbotAtivo,
        horarioAtendimentoInicio: config.horarioAtendimentoInicio,
        horarioAtendimentoFim: config.horarioAtendimentoFim,
        mensagemForaHorario: config.mensagemForaHorario,
        mensagemBoasVindas: config.mensagemBoasVindas,
        automacaoOrcamentoEnviadoAtiva: config.automacaoOrcamentoEnviadoAtiva,
        automacaoOrcamentoEnviadoTexto: config.automacaoOrcamentoEnviadoTexto,
        automacaoOrcamentoAprovadoAtiva: config.automacaoOrcamentoAprovadoAtiva,
        automacaoOrcamentoAprovadoTexto: config.automacaoOrcamentoAprovadoTexto,
        automacaoOpConcluidaAtiva: config.automacaoOpConcluidaAtiva,
        automacaoOpConcluidaTexto: config.automacaoOpConcluidaTexto,
        regrasChatbot: config.regrasChatbot,
      }}
    />
  );
}
