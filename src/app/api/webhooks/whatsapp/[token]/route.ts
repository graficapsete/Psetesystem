import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { registrarMensagemEntrada, type IdentidadeConversa } from "@/server/services/whatsapp.service";

/**
 * Webhook real da Evolution API — configurado automaticamente ao conectar
 * (ver conectarWhatsApp em whatsapp.service.ts). O token na URL identifica a
 * empresa e autentica a chamada (equivalente a um segredo compartilhado,
 * já que a Evolution API não assina as requisições por padrão).
 *
 * Payload de "messages.upsert" varia um pouco entre versões da Evolution API;
 * esta rota extrai identidade/texto/mídia de forma defensiva e ignora eventos
 * que não reconhece. O formato exato dos campos de mídia é assumido a partir da
 * documentação pública da v2 — se não reconhecer, loga o payload bruto em vez
 * de falhar silenciosamente.
 *
 * Duas garantias que dependem desta rota:
 * - `key.id` é gravado como idExterno. O Baileys reentrega a mesma mensagem em
 *   operação normal (notify e depois append), então sem esse id toda mensagem
 *   entraria duas vezes. A chave única em Mensagem faz o descarte.
 * - O JID cru é preservado. Ele é a identidade real do contato: grupo não tem
 *   telefone, e é pelo JID que se responde.
 */

interface MensagemEvolutionApi {
  key?: { remoteJid?: string; fromMe?: boolean; id?: string; participant?: string };
  pushName?: string;
  messageTimestamp?: number | string;
  message?: {
    conversation?: string;
    extendedTextMessage?: { text?: string };
    imageMessage?: { url?: string; mimetype?: string; caption?: string };
    documentMessage?: { url?: string; mimetype?: string; fileName?: string; caption?: string };
    audioMessage?: { url?: string; mimetype?: string };
    videoMessage?: { url?: string; mimetype?: string; caption?: string };
  };
}

function extrairTexto(mensagem: MensagemEvolutionApi): string | null {
  return (
    mensagem.message?.conversation ??
    mensagem.message?.extendedTextMessage?.text ??
    mensagem.message?.imageMessage?.caption ??
    mensagem.message?.documentMessage?.caption ??
    mensagem.message?.videoMessage?.caption ??
    null
  );
}

function extrairMidia(mensagem: MensagemEvolutionApi): { mimeType: string; nomeArquivo?: string } | null {
  const m = mensagem.message;
  if (!m) return null;
  const candidato = m.imageMessage ?? m.documentMessage ?? m.audioMessage ?? m.videoMessage;
  // A `url` do Baileys aponta pra um arquivo criptografado (.enc) e não serve pra baixar
  // direto — quem busca o conteúdo é o service, via /chat/getBase64FromMediaMessage usando
  // o key.id. Aqui só reconhecemos que existe mídia e de que tipo ela é.
  if (!candidato?.mimetype) return null;
  return { mimeType: candidato.mimetype, nomeArquivo: m.documentMessage?.fileName };
}

/**
 * Traduz o JID do WhatsApp na identidade da conversa.
 *
 * Antes isto era `extrairTelefone`, que tirava os não-dígitos e mandava tudo pra
 * normalizarTelefoneBR — o que prefixava "55" em identificador de grupo e destruía o JID.
 * Devolver null aqui significa "ignore esta mensagem".
 */
function extrairIdentidade(mensagem: MensagemEvolutionApi): IdentidadeConversa | null {
  const jid = mensagem.key?.remoteJid;
  if (!jid || !jid.includes("@")) return null;

  const [local, dominio] = [jid.slice(0, jid.indexOf("@")), jid.slice(jid.indexOf("@") + 1)];

  if (dominio === "g.us") {
    // Grupo: o local part é o id do grupo, não um telefone.
    return { jid, tipo: "GRUPO", telefone: null, participante: mensagem.key?.participant ?? null };
  }

  // Nada disso é contato com quem se conversa; entrariam como "telefone" falso impossível de
  // responder: stories (status@broadcast), listas de transmissão, canais do WhatsApp
  // (@newsletter, que só transmite) e @lid, o identificador de privacidade novo.
  if (dominio === "broadcast" || dominio === "lid" || dominio === "newsletter" || local === "status") return null;

  const digitos = local.replace(/\D/g, "");
  if (!digitos) return null;

  // Rede de segurança: o espaço de ids de grupo/canal começa em 1203630 e tem 18 dígitos —
  // não existe telefone assim. Se algum domínio novo do WhatsApp escapar das regras acima,
  // é melhor descartar do que gravar um contato falso com telefone corrompido.
  if (digitos.length > 15) {
    console.warn("[webhook whatsapp] JID ignorado por não parecer telefone:", jid);
    return null;
  }

  return { jid, tipo: "INDIVIDUAL", telefone: digitos, participante: null };
}

/** messageTimestamp vem em segundos (às vezes como string). Sem ele a ordem embaralha quando o webhook atrasa. */
function extrairData(mensagem: MensagemEvolutionApi): Date | undefined {
  const bruto = mensagem.messageTimestamp;
  if (bruto == null) return undefined;
  const segundos = typeof bruto === "string" ? Number(bruto) : bruto;
  if (!Number.isFinite(segundos) || segundos <= 0) return undefined;
  return new Date(segundos * 1000);
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const config = await prisma.configuracaoWhatsApp.findUnique({ where: { webhookToken: token } });
  if (!config) return NextResponse.json({ error: "Token inválido" }, { status: 401 });

  const body = await request.json().catch(() => null);
  if (!body) return NextResponse.json({ ok: true });

  const evento = body.event ?? body.Event;
  if (typeof evento === "string" && !evento.toLowerCase().includes("messages")) {
    // Outros eventos (connection.update, qrcode.updated etc.) não são tratados aqui.
    return NextResponse.json({ ok: true });
  }

  const dadosBrutos = body.data ?? body;
  const mensagens: MensagemEvolutionApi[] = Array.isArray(dadosBrutos) ? dadosBrutos : [dadosBrutos];

  for (const mensagem of mensagens) {
    const identidade = extrairIdentidade(mensagem);
    const texto = extrairTexto(mensagem);
    const midia = extrairMidia(mensagem);
    if (!identidade || (!texto && !midia)) {
      if (identidade && mensagem.message && !texto && !midia) {
        console.warn("[webhook whatsapp] mensagem não reconhecida:", JSON.stringify(mensagem.message));
      }
      continue;
    }

    try {
      await registrarMensagemEntrada(config.empresaId, {
        identidade,
        idExterno: mensagem.key?.id ?? null,
        // fromMe = mensagem que saiu deste número. Pode ser o eco de um envio nosso (a chave
        // única descarta pelo idExterno) ou uma resposta dada pelo celular — que antes se
        // perdia, deixando a thread do CRM como um registro incompleto da conversa.
        propria: !!mensagem.key?.fromMe,
        texto: texto ?? undefined,
        midia: midia ?? undefined,
        nomeContato: mensagem.pushName,
        enviadaEm: extrairData(mensagem),
      });
    } catch (error) {
      // Uma mensagem malformada não deve derrubar as demais do mesmo payload — mas antes isso
      // era um catch vazio, o que fazia perda de mensagem virar silêncio total.
      console.error("[webhook whatsapp] falha ao registrar mensagem:", error);
    }
  }

  return NextResponse.json({ ok: true });
}
