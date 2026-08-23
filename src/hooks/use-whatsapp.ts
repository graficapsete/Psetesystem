"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  ConfiguracaoWhatsAppInput,
  RegraChatbotInput,
  IniciarConversaInput,
} from "@/lib/validators/whatsapp.schema";

export interface AtendenteItem {
  id: string;
  nome: string;
}

export interface RegraChatbotItem {
  id: string;
  palavraChave: string;
  resposta: string;
  ordem: number;
  ativo: boolean;
}

export interface ConfiguracaoWhatsAppDetalhe {
  id: string;
  evolutionApiUrl: string | null;
  evolutionApiKey: string | null;
  instanceName: string | null;
  numeroConectado: string | null;
  status: string;
  webhookToken: string;
  chatbotAtivo: boolean;
  horarioAtendimentoInicio: string | null;
  horarioAtendimentoFim: string | null;
  mensagemForaHorario: string | null;
  mensagemBoasVindas: string | null;
  automacaoOrcamentoEnviadoAtiva: boolean;
  automacaoOrcamentoEnviadoTexto: string | null;
  automacaoOrcamentoAprovadoAtiva: boolean;
  automacaoOrcamentoAprovadoTexto: string | null;
  automacaoOpConcluidaAtiva: boolean;
  automacaoOpConcluidaTexto: string | null;
  regrasChatbot: RegraChatbotItem[];
}

export interface MensagemItem {
  id: string;
  direcao: "ENTRADA" | "SAIDA";
  conteudo: string;
  autorNome: string | null;
  interna: boolean;
  midiaUrl: string | null;
  midiaTipo: string | null;
  midiaNomeArquivo: string | null;
  midiaMimeType: string | null;
  midiaTamanhoBytes: number | null;
  enviadaEm: string;
  statusEnvio: string | null;
}

export type TipoConversa = "INDIVIDUAL" | "GRUPO";

export interface ConversaListItem {
  id: string;
  telefone: string | null;
  tipo: TipoConversa;
  /** Nome do contato no WhatsApp (pushName) ou assunto do grupo. */
  nomeContato: string | null;
  naoLidas: number;
  atualizadaEm: string;
  criadoEm: string;
  cliente: { nome: string } | null;
  lead: { nome: string } | null;
  atendidoPor: AtendenteItem | null;
  mensagens: MensagemItem[];
}

export interface ConversaDetalhe {
  id: string;
  telefone: string | null;
  tipo: TipoConversa;
  nomeContato: string | null;
  naoLidas: number;
  cliente: { id: string; nome: string } | null;
  lead: { id: string; nome: string } | null;
  atendidoPor: AtendenteItem | null;
  mensagens: MensagemItem[];
}

async function fetchJson<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
  const res = await fetch(input, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Erro inesperado");
  return data as T;
}

export function useConfiguracaoWhatsApp() {
  return useQuery({
    queryKey: ["whatsapp-configuracao"],
    queryFn: () => fetchJson<ConfiguracaoWhatsAppDetalhe>("/api/crm/whatsapp/configuracao"),
  });
}

export function useAtualizarConfiguracaoWhatsApp() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: ConfiguracaoWhatsAppInput) =>
      fetchJson<ConfiguracaoWhatsAppDetalhe>("/api/crm/whatsapp/configuracao", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["whatsapp-configuracao"] }),
  });
}

export function useConectarWhatsApp() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      fetchJson<{ qr: { base64?: string; pairingCode?: string }; webhookUrl: string }>("/api/crm/whatsapp/conectar", {
        method: "POST",
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["whatsapp-configuracao"] }),
  });
}

/** QR code do WhatsApp expira em segundos — refaz a busca periodicamente enquanto a tela aguarda o escaneamento. */
export function useQrCodeWhatsApp(enabled: boolean) {
  return useQuery({
    queryKey: ["whatsapp-qrcode"],
    queryFn: () => fetchJson<{ qr: { base64?: string; pairingCode?: string } }>("/api/crm/whatsapp/qrcode"),
    enabled,
    refetchInterval: enabled ? 20000 : false,
  });
}

export function useStatusWhatsApp(enabled: boolean) {
  const qc = useQueryClient();
  return useQuery({
    queryKey: ["whatsapp-status"],
    queryFn: async () => {
      const data = await fetchJson<ConfiguracaoWhatsAppDetalhe>("/api/crm/whatsapp/status");
      qc.setQueryData(["whatsapp-configuracao"], data);
      return data;
    },
    enabled,
    refetchInterval: enabled ? 4000 : false,
  });
}

export function useAddRegraChatbot() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: RegraChatbotInput) =>
      fetchJson<RegraChatbotItem>("/api/crm/whatsapp/regras", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["whatsapp-configuracao"] }),
  });
}

export function useRemoveRegraChatbot() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => fetchJson(`/api/crm/whatsapp/regras/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["whatsapp-configuracao"] }),
  });
}

export function useConversas() {
  return useQuery({
    queryKey: ["conversas"],
    queryFn: () => fetchJson<ConversaListItem[]>("/api/crm/conversas"),
    refetchInterval: 10000,
  });
}

export function useConversa(id: string) {
  return useQuery({
    queryKey: ["conversas", id],
    queryFn: () => fetchJson<ConversaDetalhe>(`/api/crm/conversas/${id}`),
    enabled: !!id,
    refetchInterval: 5000,
  });
}

export function useIniciarConversa() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: IniciarConversaInput) =>
      fetchJson<{ id: string }>("/api/crm/conversas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["conversas"] }),
  });
}

export function useEnviarMensagem(conversaId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ texto, interna }: { texto: string; interna?: boolean }) =>
      fetchJson<ConversaDetalhe>(`/api/crm/conversas/${conversaId}/mensagens`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ texto, interna }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["conversas", conversaId] });
      qc.invalidateQueries({ queryKey: ["conversas"] });
    },
  });
}

export function useEnviarMidia(conversaId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ file, legenda }: { file: File; legenda?: string }) => {
      const formData = new FormData();
      formData.append("file", file);
      if (legenda) formData.append("legenda", legenda);
      const res = await fetch(`/api/crm/conversas/${conversaId}/midia`, { method: "POST", body: formData });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Erro inesperado");
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["conversas", conversaId] });
      qc.invalidateQueries({ queryKey: ["conversas"] });
    },
  });
}

export function useAssumirConversa(conversaId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => fetchJson<ConversaDetalhe>(`/api/crm/conversas/${conversaId}/assumir`, { method: "POST" }),
    // onSettled (não só onSuccess): mesmo quando outro atendente já assumiu (erro de corrida),
    // a tela precisa recarregar pra mostrar quem realmente é o dono agora.
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["conversas", conversaId] });
      qc.invalidateQueries({ queryKey: ["conversas"] });
    },
  });
}

export function useTransferirConversa(conversaId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (funcionarioId: string | null) =>
      fetchJson<ConversaDetalhe>(`/api/crm/conversas/${conversaId}/transferir`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ funcionarioId }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["conversas", conversaId] });
      qc.invalidateQueries({ queryKey: ["conversas"] });
    },
  });
}

/** Lista enxuta de clientes para o seletor de vínculo — só busca quando o diálogo abre. */
export function useClientesResumo(enabled: boolean) {
  return useQuery({
    queryKey: ["clientes-resumo"],
    queryFn: () => fetchJson<{ id: string; nome: string }[]>("/api/clientes"),
    enabled,
    staleTime: 60_000,
  });
}

/** Liga a conversa a um cliente: um já cadastrado, ou um novo criado na hora. */
export function useVincularCliente(conversaId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { clienteId: string } | { novoCliente: Record<string, unknown> }) =>
      fetchJson<ConversaDetalhe>(`/api/crm/conversas/${conversaId}/vincular-cliente`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["conversas", conversaId] });
      qc.invalidateQueries({ queryKey: ["conversas"] });
      // O painel de contexto depende do cliente pra listar orçamentos — sem isto ele só
      // atualizaria no próximo staleTime, de um minuto.
      qc.invalidateQueries({ queryKey: ["conversas", conversaId, "contexto"] });
    },
  });
}

/** Manda o link público do orçamento pela conversa, deixando registro na thread. */
export function useEnviarOrcamento(conversaId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (orcamentoId: string) =>
      fetchJson<{ ok: true; url: string }>(`/api/crm/conversas/${conversaId}/enviar-orcamento`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orcamentoId }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["conversas", conversaId] });
      qc.invalidateQueries({ queryKey: ["conversas"] });
    },
  });
}

export function useAtendentes() {
  return useQuery({
    queryKey: ["atendentes"],
    queryFn: () => fetchJson<AtendenteItem[]>("/api/crm/atendentes"),
  });
}

export interface ContextoConversa {
  orcamentos: { id: string; numero: number; status: string; totalCentavos: number }[];
  oportunidades: { id: string; titulo: string; valorEstimadoCentavos: number | null; coluna: { nome: string } }[];
  totalMidias: number;
  temCliente: boolean;
}

export function useContextoConversa(conversaId: string) {
  return useQuery({
    queryKey: ["conversas", conversaId, "contexto"],
    queryFn: () => fetchJson<ContextoConversa>(`/api/crm/conversas/${conversaId}/contexto`),
    enabled: !!conversaId,
    staleTime: 60_000,
  });
}

export function useMarcarConversaLida(conversaId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => fetchJson(`/api/crm/conversas/${conversaId}/marcar-lida`, { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["conversas", conversaId] });
      qc.invalidateQueries({ queryKey: ["conversas"] });
    },
  });
}
