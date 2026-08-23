/**
 * Wrapper HTTP para a Evolution API (gateway self-hosted para WhatsApp via Baileys).
 * Sem Prisma aqui de propósito — só chamadas HTTP puras, para poder trocar de
 * provedor ou ajustar formato de payload sem tocar na regra de negócio em
 * whatsapp.service.ts.
 *
 * A Evolution API tem variações de formato de payload entre versões/forks.
 * Isto foi construído contra o formato mais comum da v2 (documentação pública),
 * mas sem uma instância real para testar — se algum endpoint não bater com a
 * sua instância, é só ajustar as funções deste arquivo; o resto do sistema não
 * precisa mudar.
 */

export interface EvolutionApiConfig {
  url: string;
  apiKey: string;
  instanceName: string;
}

interface EvolutionResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}

async function chamarEvolutionApi<T = unknown>(
  config: EvolutionApiConfig,
  path: string,
  init?: RequestInit,
): Promise<EvolutionResult<T>> {
  const baseUrl = config.url.replace(/\/$/, "");
  try {
    const res = await fetch(`${baseUrl}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        apikey: config.apiKey,
        ...init?.headers,
      },
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      return { success: false, error: (data && (data.message || data.error)) || `Erro HTTP ${res.status}` };
    }
    return { success: true, data: data as T };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Erro de conexão com a Evolution API" };
  }
}

/** Cria a instância na Evolution API caso ainda não exista — idempotente na prática (a maioria das versões retorna erro amigável se já existe, que é ignorado aqui). */
export async function criarInstancia(config: EvolutionApiConfig): Promise<EvolutionResult<unknown>> {
  return chamarEvolutionApi(config, "/instance/create", {
    method: "POST",
    body: JSON.stringify({
      instanceName: config.instanceName,
      qrcode: true,
      integration: "WHATSAPP-BAILEYS",
    }),
  });
}

/** Busca o QR code para conectar (escanear no celular) — só retorna algo útil se a instância ainda não estiver conectada. */
export async function obterQrCode(
  config: EvolutionApiConfig,
): Promise<EvolutionResult<{ base64?: string; pairingCode?: string }>> {
  const resultado = await chamarEvolutionApi<{
    base64?: string;
    qrcode?: { base64?: string };
    pairingCode?: string;
  }>(config, `/instance/connect/${encodeURIComponent(config.instanceName)}`);
  if (!resultado.success || !resultado.data) return { success: resultado.success, error: resultado.error };
  const base64 = resultado.data.base64 ?? resultado.data.qrcode?.base64;
  return { success: true, data: { base64, pairingCode: resultado.data.pairingCode } };
}

/** Estado atual da conexão da instância. */
export async function verificarStatusConexao(
  config: EvolutionApiConfig,
): Promise<EvolutionResult<{ estado: "open" | "connecting" | "close" | "desconhecido"; numero?: string }>> {
  const resultado = await chamarEvolutionApi<{ instance?: { state?: string } }>(
    config,
    `/instance/connectionState/${encodeURIComponent(config.instanceName)}`,
  );
  if (!resultado.success) return { success: false, error: resultado.error };
  const estadoBruto = resultado.data?.instance?.state;
  const estado = estadoBruto === "open" || estadoBruto === "connecting" || estadoBruto === "close" ? estadoBruto : "desconhecido";

  let numero: string | undefined;
  if (estado === "open") {
    const info = await chamarEvolutionApi<Array<{ ownerJid?: string; number?: string }>>(
      config,
      `/instance/fetchInstances?instanceName=${encodeURIComponent(config.instanceName)}`,
    );
    const owner = info.data?.[0]?.ownerJid ?? info.data?.[0]?.number;
    numero = owner ? owner.replace(/\D/g, "") : undefined;
  }

  return { success: true, data: { estado, numero } };
}

/** Configura o webhook de entrada — a Evolution API passa a chamar essa URL a cada mensagem/evento. */
export async function configurarWebhook(
  config: EvolutionApiConfig,
  webhookUrl: string,
): Promise<EvolutionResult<unknown>> {
  return chamarEvolutionApi(config, `/webhook/set/${encodeURIComponent(config.instanceName)}`, {
    method: "POST",
    body: JSON.stringify({
      webhook: {
        enabled: true,
        url: webhookUrl,
        events: ["MESSAGES_UPSERT", "CONNECTION_UPDATE"],
      },
    }),
  });
}

/** Envia uma mensagem de texto simples para um número (só dígitos, com DDI — ex.: 5571999999999). */
export async function enviarTexto(
  config: EvolutionApiConfig,
  numero: string,
  texto: string,
): Promise<EvolutionResult<{ id?: string }>> {
  const resultado = await chamarEvolutionApi<{ key?: { id?: string } }>(
    config,
    `/message/sendText/${encodeURIComponent(config.instanceName)}`,
    {
      method: "POST",
      body: JSON.stringify({ number: numero, text: texto }),
    },
  );
  if (!resultado.success) return { success: false, error: resultado.error };
  return { success: true, data: { id: resultado.data?.key?.id } };
}

/**
 * Assunto (nome) de um grupo. O webhook não traz esse dado — o pushName numa mensagem de
 * grupo é o nome de quem falou, não do grupo — então precisa ser buscado à parte.
 * Formato assumido da v2 pública, mesma ressalva de incerteza do restante do arquivo.
 */
export async function buscarNomeGrupo(
  config: EvolutionApiConfig,
  groupJid: string,
): Promise<EvolutionResult<string>> {
  const resultado = await chamarEvolutionApi<{ subject?: string }>(
    config,
    `/group/findGroupInfos/${encodeURIComponent(config.instanceName)}?groupJid=${encodeURIComponent(groupJid)}`,
  );
  if (!resultado.success) return { success: false, error: resultado.error };
  if (!resultado.data?.subject) return { success: false, error: "A Evolution API não devolveu o nome do grupo." };
  return { success: true, data: resultado.data.subject };
}

/**
 * Baixa a mídia de uma mensagem recebida, já decriptada, em base64.
 *
 * A `url` que vem no payload do webhook aponta para o arquivo criptografado (.enc) nos
 * servidores do WhatsApp: baixá-la direto devolve bytes ilegíveis. A chave de decriptação
 * fica com a instância, então é ela que precisa fazer esse trabalho.
 *
 * Formato do corpo assumido a partir da documentação pública da v2 — mesma ressalva de
 * incerteza das demais funções deste arquivo. Se a instância real recusar, o erro aparece
 * no log de quem chama e a mensagem é registrada sem o anexo, em vez de se perder.
 */
export async function baixarMidiaPorId(
  config: EvolutionApiConfig,
  idMensagem: string,
  remoteJid: string,
): Promise<EvolutionResult<string>> {
  const resultado = await chamarEvolutionApi<{ base64?: string }>(
    config,
    `/chat/getBase64FromMediaMessage/${encodeURIComponent(config.instanceName)}`,
    {
      method: "POST",
      body: JSON.stringify({
        message: { key: { id: idMensagem, remoteJid } },
        convertToMp4: false,
      }),
    },
  );
  if (!resultado.success) return { success: false, error: resultado.error };
  if (!resultado.data?.base64) return { success: false, error: "A Evolution API não devolveu o conteúdo da mídia." };
  return { success: true, data: resultado.data.base64 };
}

/**
 * Envia mídia (imagem/documento/áudio/vídeo) em base64 — o arquivo já fica salvo localmente
 * (uploads/), então enviamos o conteúdo lido do disco em vez de expor uma URL pública.
 * Endpoint/formato assumidos pela v2 pública da Evolution API, mesma ressalva de incerteza
 * das outras funções deste arquivo — ajustar aqui se divergir da instância real.
 */
export async function enviarMedia(
  config: EvolutionApiConfig,
  numero: string,
  midia: { base64: string; mimetype: string; tipo: "IMAGEM" | "DOCUMENTO" | "AUDIO" | "VIDEO"; nomeArquivo: string; legenda?: string },
): Promise<EvolutionResult<{ id?: string }>> {
  const mediatype =
    midia.tipo === "IMAGEM" ? "image" : midia.tipo === "VIDEO" ? "video" : midia.tipo === "AUDIO" ? "audio" : "document";

  const resultado = await chamarEvolutionApi<{ key?: { id?: string } }>(
    config,
    `/message/sendMedia/${encodeURIComponent(config.instanceName)}`,
    {
      method: "POST",
      body: JSON.stringify({
        number: numero,
        mediatype,
        mimetype: midia.mimetype,
        fileName: midia.nomeArquivo,
        media: midia.base64,
        caption: midia.legenda,
      }),
    },
  );
  if (!resultado.success) return { success: false, error: resultado.error };
  return { success: true, data: { id: resultado.data?.key?.id } };
}
