import { prisma } from "@/lib/prisma";
import { normalizarTelefoneBR } from "@/lib/utils";
import type { ConfiguracaoWhatsAppInput, RegraChatbotInput, IniciarConversaInput } from "@/lib/validators/whatsapp.schema";
import {
  criarInstancia,
  obterQrCode,
  verificarStatusConexao,
  configurarWebhook,
  enviarTexto,
  type EvolutionApiConfig,
} from "./evolution-api.service";

export async function getConfiguracaoWhatsApp(empresaId: string) {
  const existente = await prisma.configuracaoWhatsApp.findUnique({
    where: { empresaId },
    include: { regrasChatbot: { orderBy: { ordem: "asc" } } },
  });
  if (existente) return existente;
  return prisma.configuracaoWhatsApp.create({
    data: { empresaId },
    include: { regrasChatbot: { orderBy: { ordem: "asc" } } },
  });
}

export async function atualizarConfiguracaoWhatsApp(empresaId: string, data: ConfiguracaoWhatsAppInput) {
  await getConfiguracaoWhatsApp(empresaId);
  return prisma.configuracaoWhatsApp.update({
    where: { empresaId },
    data: {
      evolutionApiUrl: data.evolutionApiUrl || null,
      evolutionApiKey: data.evolutionApiKey || null,
      instanceName: data.instanceName || null,
      chatbotAtivo: data.chatbotAtivo,
      horarioAtendimentoInicio: data.horarioAtendimentoInicio || null,
      horarioAtendimentoFim: data.horarioAtendimentoFim || null,
      mensagemForaHorario: data.mensagemForaHorario || null,
      mensagemBoasVindas: data.mensagemBoasVindas || null,
      automacaoOrcamentoEnviadoAtiva: data.automacaoOrcamentoEnviadoAtiva,
      automacaoOrcamentoEnviadoTexto: data.automacaoOrcamentoEnviadoTexto || null,
      automacaoOrcamentoAprovadoAtiva: data.automacaoOrcamentoAprovadoAtiva,
      automacaoOrcamentoAprovadoTexto: data.automacaoOrcamentoAprovadoTexto || null,
      automacaoOpConcluidaAtiva: data.automacaoOpConcluidaAtiva,
      automacaoOpConcluidaTexto: data.automacaoOpConcluidaTexto || null,
    },
    include: { regrasChatbot: { orderBy: { ordem: "asc" } } },
  });
}

function paraEvolutionConfig(config: {
  evolutionApiUrl: string | null;
  evolutionApiKey: string | null;
  instanceName: string | null;
}): EvolutionApiConfig | null {
  if (!config.evolutionApiUrl || !config.evolutionApiKey || !config.instanceName) return null;
  return { url: config.evolutionApiUrl, apiKey: config.evolutionApiKey, instanceName: config.instanceName };
}

/**
 * Cria/conecta a instância na Evolution API e configura o webhook de entrada
 * apontando para esta aplicação — webhookUrl vem do request que chamou (host
 * atual), já que não há um domínio fixo configurado no projeto.
 */
export async function conectarWhatsApp(empresaId: string, webhookUrl: string) {
  const config = await getConfiguracaoWhatsApp(empresaId);
  const evolutionConfig = paraEvolutionConfig(config);
  if (!evolutionConfig) {
    throw new Error("Preencha a URL, a API key e o nome da instância antes de conectar.");
  }

  await prisma.configuracaoWhatsApp.update({ where: { empresaId }, data: { status: "CONECTANDO" } });

  await criarInstancia(evolutionConfig);
  await configurarWebhook(evolutionConfig, webhookUrl);
  const qr = await obterQrCode(evolutionConfig);
  if (!qr.success) {
    await prisma.configuracaoWhatsApp.update({ where: { empresaId }, data: { status: "DESCONECTADO" } });
    throw new Error(qr.error ?? "Não foi possível obter o QR code da Evolution API");
  }

  return qr.data;
}

/** Busca um QR code novo (o anterior expira em segundos) — chamado ao clicar em "Conectar" e depois via polling enquanto a tela aguarda o escaneamento. */
export async function atualizarQrCode(empresaId: string) {
  const config = await getConfiguracaoWhatsApp(empresaId);
  const evolutionConfig = paraEvolutionConfig(config);
  if (!evolutionConfig) {
    throw new Error("Preencha a URL, a API key e o nome da instância antes de conectar.");
  }

  const qr = await obterQrCode(evolutionConfig);
  if (!qr.success) throw new Error(qr.error ?? "Não foi possível obter o QR code da Evolution API");
  return qr.data;
}

/** Consulta o status real na Evolution API e sincroniza no banco — chamado ao abrir a tela de configuração e via polling enquanto aguarda o escaneamento do QR code. */
export async function atualizarStatusConexao(empresaId: string) {
  const config = await getConfiguracaoWhatsApp(empresaId);
  const evolutionConfig = paraEvolutionConfig(config);
  if (!evolutionConfig) return config;

  const resultado = await verificarStatusConexao(evolutionConfig);
  if (!resultado.success || !resultado.data) return config;

  const status = resultado.data.estado === "open" ? "CONECTADO" : resultado.data.estado === "connecting" ? "CONECTANDO" : "DESCONECTADO";
  return prisma.configuracaoWhatsApp.update({
    where: { empresaId },
    data: { status, numeroConectado: resultado.data.numero ?? config.numeroConectado },
    include: { regrasChatbot: { orderBy: { ordem: "asc" } } },
  });
}

export async function addRegraChatbot(empresaId: string, data: RegraChatbotInput) {
  const config = await getConfiguracaoWhatsApp(empresaId);
  return prisma.regraChatbotWhatsApp.create({
    data: {
      configuracaoId: config.id,
      palavraChave: data.palavraChave,
      resposta: data.resposta,
      ordem: data.ordem ?? 0,
    },
  });
}

export async function removeRegraChatbot(empresaId: string, regraId: string) {
  const config = await getConfiguracaoWhatsApp(empresaId);
  return prisma.regraChatbotWhatsApp.delete({ where: { id: regraId, configuracaoId: config.id } });
}

// ============ CONVERSAS E MENSAGENS ============

export function listConversas(empresaId: string) {
  return prisma.conversa.findMany({
    where: { empresaId },
    include: {
      cliente: { select: { nome: true } },
      lead: { select: { nome: true } },
      mensagens: { orderBy: { enviadaEm: "desc" }, take: 1 },
    },
    orderBy: { atualizadaEm: "desc" },
  });
}

export function getConversa(empresaId: string, id: string) {
  return prisma.conversa.findFirst({
    where: { id, empresaId },
    include: {
      cliente: { select: { id: true, nome: true } },
      lead: { select: { id: true, nome: true } },
      mensagens: { orderBy: { enviadaEm: "asc" } },
    },
  });
}

export async function marcarConversaLida(empresaId: string, id: string) {
  const conversa = await prisma.conversa.findFirst({ where: { id, empresaId } });
  if (!conversa) throw new Error("Conversa não encontrada");
  return prisma.conversa.update({ where: { id }, data: { naoLidas: 0 } });
}

async function encontrarClientePorTelefone(empresaId: string, telefoneNormalizado: string) {
  const candidatos = await prisma.cliente.findMany({
    where: { empresaId, OR: [{ telefone: { not: null } }, { celular: { not: null } }] },
    select: { id: true, telefone: true, celular: true },
  });
  return candidatos.find(
    (c) =>
      (c.telefone && normalizarTelefoneBR(c.telefone) === telefoneNormalizado) ||
      (c.celular && normalizarTelefoneBR(c.celular) === telefoneNormalizado),
  );
}

async function encontrarLeadPorTelefone(empresaId: string, telefoneNormalizado: string) {
  const candidatos = await prisma.lead.findMany({
    where: { empresaId, telefone: { not: null } },
    select: { id: true, telefone: true },
  });
  return candidatos.find((l) => l.telefone && normalizarTelefoneBR(l.telefone) === telefoneNormalizado);
}

/** Busca uma conversa existente por telefone ou cria uma nova, tentando linkar Cliente/Lead automaticamente pelo telefone. */
async function encontrarOuCriarConversaPorTelefone(
  empresaId: string,
  telefoneNormalizado: string,
  identificadorExterno?: string,
) {
  const existente = await prisma.conversa.findFirst({ where: { empresaId, telefone: telefoneNormalizado } });
  if (existente) return existente;

  const [cliente, lead] = await Promise.all([
    encontrarClientePorTelefone(empresaId, telefoneNormalizado),
    encontrarLeadPorTelefone(empresaId, telefoneNormalizado),
  ]);

  return prisma.conversa.create({
    data: {
      empresaId,
      telefone: telefoneNormalizado,
      identificadorExterno: identificadorExterno ?? null,
      canal: "WHATSAPP",
      clienteId: cliente?.id ?? null,
      leadId: lead?.id ?? null,
    },
  });
}

export async function iniciarConversa(empresaId: string, data: IniciarConversaInput) {
  const telefone = normalizarTelefoneBR(data.telefone);
  if (!telefone) throw new Error("Telefone inválido");

  let conversa = await prisma.conversa.findFirst({ where: { empresaId, telefone } });
  if (!conversa) {
    conversa = await prisma.conversa.create({
      data: {
        empresaId,
        telefone,
        canal: "WHATSAPP",
        clienteId: data.clienteId || null,
        leadId: data.leadId || null,
      },
    });
  }

  if (data.textoInicial) {
    await enviarMensagem(empresaId, conversa.id, data.textoInicial);
  }
  return conversa;
}

/** Envia uma mensagem de saída pela Evolution API e grava no histórico — usado tanto pelo envio manual quanto pelas automações/chatbot. */
export async function enviarMensagem(empresaId: string, conversaId: string, texto: string) {
  const conversa = await prisma.conversa.findFirst({ where: { id: conversaId, empresaId } });
  if (!conversa) throw new Error("Conversa não encontrada");
  if (!conversa.telefone) throw new Error("Esta conversa não tem telefone associado");

  const config = await getConfiguracaoWhatsApp(empresaId);
  const evolutionConfig = paraEvolutionConfig(config);
  if (!evolutionConfig) throw new Error("WhatsApp não está configurado para esta empresa");

  const resultado = await enviarTexto(evolutionConfig, conversa.telefone, texto);

  await prisma.mensagem.create({
    data: {
      conversaId,
      direcao: "SAIDA",
      conteudo: texto,
      statusEnvio: resultado.success ? "ENVIADA" : "FALHA",
    },
  });
  await prisma.conversa.update({ where: { id: conversaId }, data: { atualizadaEm: new Date() } });

  if (!resultado.success) throw new Error(resultado.error ?? "Falha ao enviar mensagem pelo WhatsApp");
  return { ok: true };
}

/**
 * Ponto de entrada do webhook: registra a mensagem recebida, linka
 * Cliente/Lead pelo telefone quando possível, e dispara o chatbot (se ativo)
 * em seguida. Retorna a conversa para o chamador (rota) poder logar/depurar.
 */
export async function registrarMensagemEntrada(
  empresaId: string,
  dados: { telefone: string; texto: string; nomeContato?: string; identificadorExterno?: string },
) {
  const telefone = normalizarTelefoneBR(dados.telefone);
  if (!telefone) throw new Error("Telefone inválido no payload do webhook");

  const conversa = await encontrarOuCriarConversaPorTelefone(empresaId, telefone, dados.identificadorExterno);

  await prisma.mensagem.create({
    data: {
      conversaId: conversa.id,
      direcao: "ENTRADA",
      conteudo: dados.texto,
      autorNome: dados.nomeContato ?? null,
    },
  });
  await prisma.conversa.update({
    where: { id: conversa.id },
    data: { atualizadaEm: new Date(), naoLidas: { increment: 1 } },
  });

  await processarChatbot(empresaId, conversa.id, dados.texto);

  return conversa;
}

function dentroDoHorarioAtendimento(inicio: string | null, fim: string | null): boolean {
  if (!inicio || !fim) return true;
  const agora = new Date();
  const minutosAgora = agora.getHours() * 60 + agora.getMinutes();
  const [hIni, mIni] = inicio.split(":").map(Number);
  const [hFim, mFim] = fim.split(":").map(Number);
  const minutosIni = hIni * 60 + mIni;
  const minutosFim = hFim * 60 + mFim;
  return minutosAgora >= minutosIni && minutosAgora <= minutosFim;
}

/**
 * Chatbot baseado em regras (sem IA generativa, para ser previsível): mensagem
 * de boas-vindas na primeira mensagem de uma conversa nova, mensagem fora do
 * horário de atendimento quando configurado, e regras de palavra-chave
 * (contains, case-insensitive) por ordem — a primeira que bater responde.
 */
async function processarChatbot(empresaId: string, conversaId: string, textoRecebido: string) {
  const config = await getConfiguracaoWhatsApp(empresaId);
  if (!config.chatbotAtivo) return;

  const totalMensagensAnteriores = await prisma.mensagem.count({ where: { conversaId } });
  const primeiraMensagem = totalMensagensAnteriores <= 1; // a que acabou de ser criada já conta

  try {
    if (primeiraMensagem && config.mensagemBoasVindas) {
      await enviarMensagem(empresaId, conversaId, config.mensagemBoasVindas);
      return;
    }

    if (!dentroDoHorarioAtendimento(config.horarioAtendimentoInicio, config.horarioAtendimentoFim)) {
      if (config.mensagemForaHorario) await enviarMensagem(empresaId, conversaId, config.mensagemForaHorario);
      return;
    }

    const textoLower = textoRecebido.toLowerCase();
    const regraEncontrada = config.regrasChatbot
      .filter((r) => r.ativo)
      .find((r) => r.palavraChave === "" || textoLower.includes(r.palavraChave.toLowerCase()));
    if (regraEncontrada) {
      await enviarMensagem(empresaId, conversaId, regraEncontrada.resposta);
    }
  } catch {
    // Falha ao enviar a resposta automática não deve derrubar o recebimento da mensagem original.
  }
}

/** Substitui variáveis {{chave}} no template pelo valor correspondente em `dados` (sem coincidência, remove a variável). */
function preencherTemplate(template: string, dados: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, chave) => dados[chave] ?? "");
}

export type TipoAutomacaoWhatsApp = "ORCAMENTO_ENVIADO" | "ORCAMENTO_APROVADO" | "OP_CONCLUIDA";

/**
 * Dispara uma mensagem automática configurada para este gatilho, se ativa.
 * Chamado a partir de orcamentos.service.ts (envio/aprovação) e
 * pcp.service.ts (conclusão de OP) — nunca lança erro para não quebrar o
 * fluxo principal caso o WhatsApp não esteja configurado/conectado.
 */
export async function dispararAutomacao(
  empresaId: string,
  tipo: TipoAutomacaoWhatsApp,
  telefone: string | null | undefined,
  variaveis: Record<string, string>,
) {
  try {
    if (!telefone) return;
    const config = await getConfiguracaoWhatsApp(empresaId);
    if (config.status !== "CONECTADO") return;

    const mapa: Record<TipoAutomacaoWhatsApp, { ativa: boolean; texto: string | null }> = {
      ORCAMENTO_ENVIADO: { ativa: config.automacaoOrcamentoEnviadoAtiva, texto: config.automacaoOrcamentoEnviadoTexto },
      ORCAMENTO_APROVADO: {
        ativa: config.automacaoOrcamentoAprovadoAtiva,
        texto: config.automacaoOrcamentoAprovadoTexto,
      },
      OP_CONCLUIDA: { ativa: config.automacaoOpConcluidaAtiva, texto: config.automacaoOpConcluidaTexto },
    };
    const regra = mapa[tipo];
    if (!regra.ativa || !regra.texto) return;

    const telefoneNormalizado = normalizarTelefoneBR(telefone);
    if (!telefoneNormalizado) return;

    const conversa = await encontrarOuCriarConversaPorTelefone(empresaId, telefoneNormalizado);
    const texto = preencherTemplate(regra.texto, variaveis);
    await enviarMensagem(empresaId, conversa.id, texto);
  } catch {
    // Automação é best-effort — nunca deve impedir a ação principal (enviar orçamento, concluir OP etc.).
  }
}
