import { prisma } from "@/lib/prisma";
import { cifrar, decifrar } from "@/lib/crypto";

/**
 * Wrapper HTTP para a API da OpenAI, usado pelos botões "Sugerir com IA" espalhados
 * no sistema. Sem Prisma nas funções de chamada — só fetch puro, mesmo espírito de
 * evolution-api.service.ts, para poder trocar de provedor sem tocar na regra de negócio.
 *
 * Toda chamada aqui é "nice to have": nunca lança exceção. Se a IA falhar (key ausente/
 * inválida, rate limit, timeout, resposta em formato inesperado), quem chamou recebe
 * um resultado com success:false e segue o fluxo normal do formulário sem a sugestão.
 */

const OPENAI_CHAT_COMPLETIONS_URL = "https://api.openai.com/v1/chat/completions";
const TIMEOUT_MS_PADRAO = 20_000;

export interface OpenAIConfig {
  apiKey: string;
  modelo: string;
}

interface OpenAIResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}

interface JsonSchemaSaida {
  name: string;
  schema: object;
  strict?: boolean;
}

async function chamarChatCompletions(
  config: OpenAIConfig,
  params: {
    systemPrompt: string;
    userPrompt: string;
    jsonSchema?: JsonSchemaSaida;
    timeoutMs?: number;
  },
): Promise<OpenAIResult<string>> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), params.timeoutMs ?? TIMEOUT_MS_PADRAO);

  try {
    const res = await fetch(OPENAI_CHAT_COMPLETIONS_URL, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.modelo,
        messages: [
          { role: "system", content: params.systemPrompt },
          { role: "user", content: params.userPrompt },
        ],
        ...(params.jsonSchema
          ? {
              response_format: {
                type: "json_schema",
                json_schema: {
                  name: params.jsonSchema.name,
                  schema: params.jsonSchema.schema,
                  strict: params.jsonSchema.strict ?? true,
                },
              },
            }
          : {}),
      }),
    });

    const data = await res.json().catch(() => null);

    if (!res.ok) {
      if (res.status === 401) return { success: false, error: "Chave da OpenAI inválida ou não configurada." };
      if (res.status === 429) return { success: false, error: "Limite de uso da IA atingido — tente novamente em instantes." };
      const mensagem = data?.error?.message;
      return { success: false, error: mensagem || `Erro HTTP ${res.status} ao chamar a IA.` };
    }

    const conteudo = data?.choices?.[0]?.message?.content;
    if (typeof conteudo !== "string" || conteudo.length === 0) {
      return { success: false, error: "A IA não retornou uma resposta utilizável." };
    }
    return { success: true, data: conteudo };
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      return { success: false, error: "A IA demorou muito para responder." };
    }
    return { success: false, error: error instanceof Error ? error.message : "Erro de conexão com a IA." };
  } finally {
    clearTimeout(timeout);
  }
}

/** Chamada com saída estruturada (JSON Schema) — usada quando a resposta precisa preencher um formulário. */
export async function chamarOpenAIEstruturado<T>(
  config: OpenAIConfig,
  params: { systemPrompt: string; userPrompt: string; jsonSchema: JsonSchemaSaida; timeoutMs?: number },
): Promise<OpenAIResult<T>> {
  const resultado = await chamarChatCompletions(config, params);
  if (!resultado.success || !resultado.data) return { success: false, error: resultado.error };

  try {
    const parsed = JSON.parse(resultado.data) as T;
    return { success: true, data: parsed };
  } catch {
    return { success: false, error: "A IA retornou um formato inesperado." };
  }
}

/** Chamada de texto livre — usada para os resumos (PCP, financeiro). */
export async function chamarOpenAITexto(
  config: OpenAIConfig,
  params: { systemPrompt: string; userPrompt: string; timeoutMs?: number },
): Promise<OpenAIResult<string>> {
  return chamarChatCompletions(config, params);
}

// ============ CONFIGURAÇÃO POR EMPRESA ============

export async function getConfiguracaoIA(empresaId: string) {
  const existente = await prisma.configuracaoIA.findUnique({ where: { empresaId } });
  if (existente) return existente;
  return prisma.configuracaoIA.create({ data: { empresaId } });
}

/** Versão segura para expor ao client — nunca devolve a key em texto puro. */
export async function getConfiguracaoIAMascarada(empresaId: string) {
  const config = await getConfiguracaoIA(empresaId);
  return {
    modelo: config.modelo,
    ativo: config.ativo,
    apiKeyConfigurada: !!config.openaiApiKeyCifrada,
  };
}

export async function atualizarConfiguracaoIA(
  empresaId: string,
  data: { openaiApiKey?: string; modelo: string; ativo: boolean },
) {
  await getConfiguracaoIA(empresaId);
  return prisma.configuracaoIA.update({
    where: { empresaId },
    data: {
      // string vazia/ausente = manter a key já salva (o client nunca recebe o valor
      // atual de volta, então não tem como reenviar "o mesmo valor" de propósito).
      ...(data.openaiApiKey ? { openaiApiKeyCifrada: cifrar(data.openaiApiKey) } : {}),
      modelo: data.modelo,
      ativo: data.ativo,
    },
  });
}

/** Monta o config pronto para chamar a IA (key decifrada) — retorna null se não configurada/desativada. */
export async function paraOpenAIConfig(empresaId: string): Promise<OpenAIConfig | null> {
  const config = await getConfiguracaoIA(empresaId);
  if (!config.ativo || !config.openaiApiKeyCifrada) return null;
  try {
    return { apiKey: decifrar(config.openaiApiKeyCifrada), modelo: config.modelo };
  } catch {
    return null;
  }
}
