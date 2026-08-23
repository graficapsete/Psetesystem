import "server-only";
import { prisma } from "@/lib/prisma";
import { cifrar, decifrar } from "@/lib/crypto";

/**
 * Wrapper HTTP para a API do Google Drive (v3) + configuração OAuth por empresa.
 *
 * Mesma filosofia de evolution-api.service.ts e openai.service.ts: só fetch nativo (sem o
 * pacote googleapis, que arrastaria dezenas de MB pra imagem Docker por causa de meia dúzia
 * de endpoints) e nenhuma função lança — todas devolvem { success, data?, error?, codigo? }.
 * Quem chama decide o que fazer com a falha; no nosso caso, storage.service cai pro disco.
 *
 * Escopo usado: drive.file — acesso só aos arquivos que este app criou. É classificado pelo
 * Google como não sensível, então não exige processo de verificação. A contrapartida é que o
 * app não enxerga nada que ele não tenha criado: por isso a pasta raiz é criada por nós, e não
 * escolhida pelo usuário entre as pastas que já existem no Drive dele.
 */

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const REVOKE_URL = "https://oauth2.googleapis.com/revoke";
const API_URL = "https://www.googleapis.com/drive/v3";
const UPLOAD_URL = "https://www.googleapis.com/upload/drive/v3";

const ESCOPO = "https://www.googleapis.com/auth/drive.file";
const MIME_PASTA = "application/vnd.google-apps.folder";

// Metadados são rápidos; transferir 50MB de arte pela banda de subida do VPS não é.
// Deixar tudo em 20s seria o clássico "funciona no dev, estoura em produção".
const TIMEOUT_MS_PADRAO = 20_000;
const TIMEOUT_MS_TRANSFERENCIA = 120_000;

export type CodigoErroDrive =
  | "SEM_CREDENCIAL"
  | "REAUTENTICAR"
  | "NAO_ENCONTRADO"
  | "COTA_EXCEDIDA"
  | "RATE_LIMIT"
  | "TIMEOUT"
  | "HTTP"
  | "REDE";

export interface DriveResult<T> {
  success: boolean;
  data?: T;
  error?: string;
  codigo?: CodigoErroDrive;
}

export interface DriveConfig {
  empresaId: string;
  refreshToken: string;
}

function falha<T>(codigo: CodigoErroDrive, error: string): DriveResult<T> {
  return { success: false, codigo, error };
}

// ============ CREDENCIAIS DO APP (env, não banco) ============

// Client id/secret são de um único app OAuth do sistema inteiro, então vivem em variável de
// ambiente. O que é por empresa é o refresh token, esse sim guardado (cifrado) no banco.

function clientId(): string | undefined {
  return process.env.GOOGLE_DRIVE_CLIENT_ID;
}

function clientSecret(): string | undefined {
  return process.env.GOOGLE_DRIVE_CLIENT_SECRET;
}

/**
 * URI de redirecionamento — sempre de env, nunca derivada do header Host da requisição:
 * atrás do Traefik o Host é controlável por quem chama, e o Google exige correspondência
 * exata com o que foi cadastrado no console.
 */
function redirectUri(): string | undefined {
  return process.env.GOOGLE_DRIVE_REDIRECT_URI;
}

export function credenciaisOAuthConfiguradas(): boolean {
  return !!clientId() && !!clientSecret() && !!redirectUri();
}

export function montarUrlAutorizacao(state: string): string | null {
  if (!credenciaisOAuthConfiguradas()) return null;
  const params = new URLSearchParams({
    client_id: clientId()!,
    redirect_uri: redirectUri()!,
    response_type: "code",
    scope: ESCOPO,
    // offline + consent: sem os dois o Google não devolve refresh_token numa reconexão
    // (ele só manda de primeira, e a gente precisa dele toda vez que reconectam).
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state,
  });
  return `${AUTH_URL}?${params.toString()}`;
}

// ============ TOKENS ============

interface TokenCacheado {
  accessToken: string;
  expiraEmMs: number;
}

// Cache por processo. Num VPS de container único isso é exatamente o que queremos; um cold
// start custa no máximo um refresh a mais. As promessas em voo são desduplicadas pra dois
// uploads simultâneos não dispararem dois refreshes.
const cacheTokens = new Map<string, TokenCacheado>();
const refreshesEmVoo = new Map<string, Promise<DriveResult<string>>>();

async function pedirAccessToken(refreshToken: string): Promise<DriveResult<string>> {
  if (!credenciaisOAuthConfiguradas()) {
    return falha("SEM_CREDENCIAL", "Credenciais do Google Drive não configuradas no servidor.");
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS_PADRAO);
  try {
    const res = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId()!,
        client_secret: clientSecret()!,
        refresh_token: refreshToken,
        grant_type: "refresh_token",
      }),
      signal: controller.signal,
    });
    const dados = await res.json().catch(() => null);
    if (!res.ok) {
      // invalid_grant = token revogado, senha da conta trocada, ou o app ficou em "Teste"
      // e passou dos 7 dias. Em todos os casos a saída é a mesma: reconectar.
      if (dados?.error === "invalid_grant") {
        return falha(
          "REAUTENTICAR",
          "A conexão com o Google Drive expirou ou foi revogada. Reconecte a conta em Configurações › Google Drive.",
        );
      }
      return falha("HTTP", dados?.error_description ?? `Erro HTTP ${res.status} ao renovar o token do Google.`);
    }
    return { success: true, data: dados.access_token as string };
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      return falha("TIMEOUT", "Tempo esgotado ao renovar o token do Google Drive.");
    }
    return falha("REDE", "Não foi possível conectar ao Google para renovar o token.");
  } finally {
    clearTimeout(timeout);
  }
}

async function getAccessToken(config: DriveConfig): Promise<DriveResult<string>> {
  const cacheado = cacheTokens.get(config.empresaId);
  // Margem de 60s pra não usar um token que expira no meio da requisição.
  if (cacheado && cacheado.expiraEmMs - 60_000 > Date.now()) {
    return { success: true, data: cacheado.accessToken };
  }

  const emVoo = refreshesEmVoo.get(config.empresaId);
  if (emVoo) return emVoo;

  const promessa = (async () => {
    const resultado = await pedirAccessToken(config.refreshToken);
    if (resultado.success && resultado.data) {
      // Access token do Google dura 3600s; guardamos 3000s por segurança.
      cacheTokens.set(config.empresaId, {
        accessToken: resultado.data,
        expiraEmMs: Date.now() + 3_000_000,
      });
    }
    return resultado;
  })();

  refreshesEmVoo.set(config.empresaId, promessa);
  try {
    return await promessa;
  } finally {
    refreshesEmVoo.delete(config.empresaId);
  }
}

function invalidarTokenCacheado(empresaId: string) {
  cacheTokens.delete(empresaId);
}

/** Troca o `code` do callback OAuth pelo refresh token permanente. */
export async function trocarCodigoPorTokens(
  code: string,
): Promise<DriveResult<{ refreshToken: string; accessToken: string }>> {
  if (!credenciaisOAuthConfiguradas()) {
    return falha("SEM_CREDENCIAL", "Credenciais do Google Drive não configuradas no servidor.");
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS_PADRAO);
  try {
    const res = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId()!,
        client_secret: clientSecret()!,
        redirect_uri: redirectUri()!,
        code,
        grant_type: "authorization_code",
      }),
      signal: controller.signal,
    });
    const dados = await res.json().catch(() => null);
    if (!res.ok) {
      return falha("HTTP", dados?.error_description ?? `Erro HTTP ${res.status} ao autorizar com o Google.`);
    }
    if (!dados?.refresh_token) {
      // Acontece quando a conta já autorizou este app antes e o Google decide não reemitir.
      // prompt=consent evita, mas se acontecer o usuário precisa revogar o acesso e refazer.
      return falha(
        "HTTP",
        "O Google não devolveu um token de acesso permanente. Remova o acesso do app em myaccount.google.com/permissions e conecte de novo.",
      );
    }
    return { success: true, data: { refreshToken: dados.refresh_token, accessToken: dados.access_token } };
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      return falha("TIMEOUT", "Tempo esgotado ao autorizar com o Google.");
    }
    return falha("REDE", "Não foi possível conectar ao Google para concluir a autorização.");
  } finally {
    clearTimeout(timeout);
  }
}

/** Revoga o refresh token no Google. Best-effort — desconectar localmente não pode depender disso. */
export async function revogarRefreshToken(refreshToken: string): Promise<void> {
  try {
    await fetch(REVOKE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ token: refreshToken }),
      signal: AbortSignal.timeout(TIMEOUT_MS_PADRAO),
    });
  } catch {
    // Sem tratamento: a conexão local é apagada de qualquer forma.
  }
}

// ============ CHAMADA GENÉRICA À API ============

function mapearErroHttp(status: number, corpo: unknown): DriveResult<never> {
  const detalhe = corpo as { error?: { message?: string; errors?: { reason?: string }[] } } | null;
  const motivo = detalhe?.error?.errors?.[0]?.reason;
  const mensagem = detalhe?.error?.message;

  if (status === 401) {
    return falha("REAUTENTICAR", "A conexão com o Google Drive expirou. Reconecte a conta.");
  }
  if (status === 403 && motivo === "storageQuotaExceeded") {
    return falha("COTA_EXCEDIDA", "O Google Drive da conta conectada está sem espaço.");
  }
  if (status === 429 || motivo === "rateLimitExceeded" || motivo === "userRateLimitExceeded") {
    return falha("RATE_LIMIT", "O Google recusou temporariamente por excesso de requisições. Tente de novo em instantes.");
  }
  if (status === 404) {
    return falha("NAO_ENCONTRADO", "Arquivo ou pasta não encontrada no Google Drive.");
  }
  return falha("HTTP", mensagem ?? `Erro HTTP ${status} na API do Google Drive.`);
}

/**
 * Executa uma chamada autenticada. Em 401 invalida o token cacheado e tenta uma única vez de
 * novo — cobre o caso do token ter expirado entre o cache e a chamada.
 */
async function chamarDrive(
  config: DriveConfig,
  url: string,
  init: RequestInit,
  timeoutMs = TIMEOUT_MS_PADRAO,
  jaRepetiu = false,
): Promise<DriveResult<Response>> {
  const token = await getAccessToken(config);
  if (!token.success || !token.data) {
    return { success: false, error: token.error, codigo: token.codigo };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...init,
      headers: { ...init.headers, Authorization: `Bearer ${token.data}` },
      signal: controller.signal,
    });

    if (res.status === 401 && !jaRepetiu) {
      invalidarTokenCacheado(config.empresaId);
      clearTimeout(timeout);
      return chamarDrive(config, url, init, timeoutMs, true);
    }
    if (!res.ok) {
      const corpo = await res.json().catch(() => null);
      return mapearErroHttp(res.status, corpo);
    }
    return { success: true, data: res };
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      return falha("TIMEOUT", "Tempo esgotado na comunicação com o Google Drive.");
    }
    return falha("REDE", "Não foi possível conectar ao Google Drive.");
  } finally {
    clearTimeout(timeout);
  }
}

// ============ PASTAS E ARQUIVOS ============

/**
 * Deixa o nome seguro para virar nome de pasta/arquivo no Drive: tira barras e caracteres de
 * controle, normaliza espaços e limita o tamanho. Acentos são preservados — o Drive é UTF-8.
 */
export function sanitizarNomeDrive(nome: string): string {
  const limpo = Array.from(nome)
    // Fora caracteres de controle, que o Drive rejeita em nome de arquivo.
    .filter((c) => c.charCodeAt(0) >= 32 && c.charCodeAt(0) !== 127)
    .join("")
    .replace(/[/\\]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
  return (limpo || "Sem nome").slice(0, 100);
}

/**
 * Escapa um valor para interpolar com segurança na query `q` do Drive. Nome de cliente com
 * apóstrofo ("OS 12 - D'Angelo Comunicação") quebraria a busca sem isso.
 */
function escaparParaQuery(valor: string): string {
  return valor.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

export async function encontrarOuCriarPasta(
  config: DriveConfig,
  nome: string,
  parentId: string | null,
): Promise<DriveResult<string>> {
  const nomeSeguro = sanitizarNomeDrive(nome);
  const filtros = [
    `name='${escaparParaQuery(nomeSeguro)}'`,
    `mimeType='${MIME_PASTA}'`,
    "trashed=false",
    parentId ? `'${escaparParaQuery(parentId)}' in parents` : "'root' in parents",
  ];
  const buscaUrl = `${API_URL}/files?q=${encodeURIComponent(filtros.join(" and "))}&fields=files(id)&pageSize=1`;

  const busca = await chamarDrive(config, buscaUrl, { method: "GET" });
  if (!busca.success || !busca.data) return { success: false, error: busca.error, codigo: busca.codigo };

  const encontrado = await busca.data.json().catch(() => null);
  const existente = encontrado?.files?.[0]?.id;
  if (existente) return { success: true, data: existente as string };

  const criacao = await chamarDrive(config, `${API_URL}/files?fields=id`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: nomeSeguro,
      mimeType: MIME_PASTA,
      ...(parentId ? { parents: [parentId] } : {}),
    }),
  });
  if (!criacao.success || !criacao.data) return { success: false, error: criacao.error, codigo: criacao.codigo };

  const criada = await criacao.data.json().catch(() => null);
  if (!criada?.id) return falha("HTTP", "O Google Drive não devolveu o id da pasta criada.");
  return { success: true, data: criada.id as string };
}

/** Resolve (criando o que faltar) um caminho de pastas aninhadas a partir de uma pasta base. */
export async function resolverCaminhoPastas(
  config: DriveConfig,
  raizId: string,
  partes: string[],
): Promise<DriveResult<string>> {
  let atual = raizId;
  for (const parte of partes) {
    const resultado = await encontrarOuCriarPasta(config, parte, atual);
    if (!resultado.success || !resultado.data) return resultado;
    atual = resultado.data;
  }
  return { success: true, data: atual };
}

/**
 * Envia um arquivo usando upload resumable, sempre — mesmo para arquivos pequenos.
 *
 * O multipart do Drive só vale até 5MB e as artes chegam a 50MB, então o resumable é
 * obrigatório de qualquer jeito; manter os dois caminhos custaria duas montagens de request
 * e duas superfícies de erro para economizar um round trip nos arquivos pequenos. Sem
 * chunking: o conteúdo já está inteiro em memória (é assim que o upload chega do formData),
 * então fatiar não economizaria nada.
 */
export async function enviarArquivo(
  config: DriveConfig,
  params: { nome: string; mimeType: string; conteudo: Buffer; pastaId: string },
): Promise<DriveResult<{ id: string }>> {
  const inicio = await chamarDrive(config, `${UPLOAD_URL}/files?uploadType=resumable&fields=id`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json; charset=UTF-8",
      "X-Upload-Content-Type": params.mimeType,
      "X-Upload-Content-Length": String(params.conteudo.byteLength),
    },
    body: JSON.stringify({
      name: sanitizarNomeDrive(params.nome),
      mimeType: params.mimeType,
      parents: [params.pastaId],
    }),
  });
  if (!inicio.success || !inicio.data) return { success: false, error: inicio.error, codigo: inicio.codigo };

  const sessionUri = inicio.data.headers.get("location");
  if (!sessionUri) return falha("HTTP", "O Google Drive não abriu a sessão de upload.");

  const envio = await chamarDrive(
    config,
    sessionUri,
    {
      method: "PUT",
      headers: { "Content-Type": params.mimeType },
      body: new Uint8Array(params.conteudo),
    },
    TIMEOUT_MS_TRANSFERENCIA,
  );
  if (!envio.success || !envio.data) return { success: false, error: envio.error, codigo: envio.codigo };

  const criado = await envio.data.json().catch(() => null);
  if (!criado?.id) return falha("HTTP", "O Google Drive não devolveu o id do arquivo enviado.");
  return { success: true, data: { id: criado.id as string } };
}

export async function baixarArquivo(config: DriveConfig, fileId: string): Promise<DriveResult<Buffer>> {
  const res = await chamarDrive(
    config,
    `${API_URL}/files/${encodeURIComponent(fileId)}?alt=media`,
    { method: "GET" },
    TIMEOUT_MS_TRANSFERENCIA,
  );
  if (!res.success || !res.data) return { success: false, error: res.error, codigo: res.codigo };
  const buffer = Buffer.from(await res.data.arrayBuffer());
  return { success: true, data: buffer };
}

/** Igual ao baixarArquivo, mas devolve o corpo como stream — usado pelo zip de artes. */
export async function baixarArquivoStream(
  config: DriveConfig,
  fileId: string,
): Promise<DriveResult<ReadableStream<Uint8Array>>> {
  const res = await chamarDrive(
    config,
    `${API_URL}/files/${encodeURIComponent(fileId)}?alt=media`,
    { method: "GET" },
    TIMEOUT_MS_TRANSFERENCIA,
  );
  if (!res.success || !res.data) return { success: false, error: res.error, codigo: res.codigo };
  if (!res.data.body) return falha("HTTP", "O Google Drive devolveu uma resposta sem conteúdo.");
  return { success: true, data: res.data.body };
}

/** Manda pra lixeira em vez de apagar de vez — dá chance de recuperar um apagão acidental. */
export async function moverParaLixeira(config: DriveConfig, fileId: string): Promise<DriveResult<null>> {
  const res = await chamarDrive(config, `${API_URL}/files/${encodeURIComponent(fileId)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ trashed: true }),
  });
  if (!res.success) return { success: false, error: res.error, codigo: res.codigo };
  return { success: true, data: null };
}

export interface InfoContaDrive {
  email: string | null;
  usadoBytes: number | null;
  limiteBytes: number | null;
}

/**
 * E-mail da conta conectada + consumo de espaço. O escopo drive.file autoriza about.get,
 * então dá pra mostrar a cota sem pedir um escopo maior (que dispararia verificação do Google).
 */
export async function obterInfoConta(config: DriveConfig): Promise<DriveResult<InfoContaDrive>> {
  const res = await chamarDrive(config, `${API_URL}/about?fields=user(emailAddress),storageQuota(limit,usage)`, {
    method: "GET",
  });
  if (!res.success || !res.data) return { success: false, error: res.error, codigo: res.codigo };

  const dados = await res.data.json().catch(() => null);
  const limite = dados?.storageQuota?.limit;
  const usado = dados?.storageQuota?.usage;
  return {
    success: true,
    data: {
      email: dados?.user?.emailAddress ?? null,
      // Contas sem limite (Workspace ilimitado) simplesmente omitem `limit`.
      limiteBytes: limite != null ? Number(limite) : null,
      usadoBytes: usado != null ? Number(usado) : null,
    },
  };
}

// ============ CONFIGURAÇÃO POR EMPRESA ============

export async function getConfiguracaoDrive(empresaId: string) {
  const existente = await prisma.configuracaoDrive.findUnique({ where: { empresaId } });
  if (existente) return existente;
  return prisma.configuracaoDrive.create({ data: { empresaId } });
}

/** Versão segura para o client — nunca devolve o refresh token. */
export async function getConfiguracaoDriveMascarada(empresaId: string) {
  const config = await getConfiguracaoDrive(empresaId);
  return {
    conectado: !!config.refreshTokenCifrada,
    contaEmail: config.contaEmail,
    pastaRaizNome: config.pastaRaizNome,
    ativo: config.ativo,
    precisaReconectar: !!config.erroUltimaChamada,
    mensagemErro: config.erroUltimaChamada,
    credenciaisAusentes: !credenciaisOAuthConfiguradas(),
    conectadoEm: config.conectadoEm,
  };
}

export async function atualizarConfiguracaoDrive(
  empresaId: string,
  data: { pastaRaizNome: string; ativo: boolean },
) {
  await getConfiguracaoDrive(empresaId);
  const atual = await prisma.configuracaoDrive.findUnique({ where: { empresaId } });
  return prisma.configuracaoDrive.update({
    where: { empresaId },
    data: {
      pastaRaizNome: data.pastaRaizNome,
      ativo: data.ativo,
      // Trocar o nome da pasta raiz obriga a resolver (ou criar) outra pasta no próximo upload.
      ...(atual && atual.pastaRaizNome !== data.pastaRaizNome ? { pastaRaizId: null } : {}),
    },
  });
}

export async function salvarConexaoDrive(
  empresaId: string,
  dados: { refreshToken: string; contaEmail: string | null },
) {
  await getConfiguracaoDrive(empresaId);
  invalidarTokenCacheado(empresaId);
  return prisma.configuracaoDrive.update({
    where: { empresaId },
    data: {
      refreshTokenCifrada: cifrar(dados.refreshToken),
      contaEmail: dados.contaEmail,
      conectadoEm: new Date(),
      erroUltimaChamada: null,
      ativo: true,
    },
  });
}

export async function desconectarDrive(empresaId: string) {
  const config = await getConfiguracaoDrive(empresaId);
  if (config.refreshTokenCifrada) {
    try {
      await revogarRefreshToken(decifrar(config.refreshTokenCifrada));
    } catch {
      // Token ilegível (ex.: SESSION_SECRET rotacionado) — desconectar localmente mesmo assim.
    }
  }
  invalidarTokenCacheado(empresaId);
  return prisma.configuracaoDrive.update({
    where: { empresaId },
    data: {
      refreshTokenCifrada: null,
      contaEmail: null,
      pastaRaizId: null,
      conectadoEm: null,
      erroUltimaChamada: null,
    },
  });
}

/** Registra (ou limpa) o motivo da última falha, pra tela poder pedir reconexão. */
export async function registrarErroDrive(empresaId: string, mensagem: string | null) {
  await prisma.configuracaoDrive
    .update({ where: { empresaId }, data: { erroUltimaChamada: mensagem } })
    .catch(() => {});
}

/** Config pronto para chamar o Drive — null significa "integração desligada", não erro. */
export async function paraDriveConfig(empresaId: string): Promise<DriveConfig | null> {
  const config = await getConfiguracaoDrive(empresaId);
  if (!config.ativo || !config.refreshTokenCifrada) return null;
  try {
    return { empresaId, refreshToken: decifrar(config.refreshTokenCifrada) };
  } catch {
    // Cifra ilegível (o caso real: SESSION_SECRET foi rotacionado). Tratar como "precisa
    // reconectar" em vez de estourar — o upload cai no disco e a tela avisa o usuário.
    await registrarErroDrive(
      empresaId,
      "Não foi possível ler a credencial salva do Google Drive. Reconecte a conta.",
    );
    return null;
  }
}

/** Garante a pasta raiz da empresa no Drive, reaproveitando o id já salvo quando houver. */
export async function garantirPastaRaiz(empresaId: string, config: DriveConfig): Promise<DriveResult<string>> {
  const salva = await getConfiguracaoDrive(empresaId);
  if (salva.pastaRaizId) return { success: true, data: salva.pastaRaizId };

  const resultado = await encontrarOuCriarPasta(config, salva.pastaRaizNome, null);
  if (!resultado.success || !resultado.data) return resultado;

  await prisma.configuracaoDrive
    .update({ where: { empresaId }, data: { pastaRaizId: resultado.data } })
    .catch(() => {});
  return resultado;
}
