import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { registrarMensagemEntrada } from "@/server/services/whatsapp.service";

/**
 * Webhook real da Evolution API — configurado automaticamente ao conectar
 * (ver conectarWhatsApp em whatsapp.service.ts). O token na URL identifica a
 * empresa e autentica a chamada (equivalente a um segredo compartilhado,
 * já que a Evolution API não assina as requisições por padrão).
 *
 * Payload de "messages.upsert" varia um pouco entre versões da Evolution API;
 * esta rota tenta extrair telefone/texto/nome/mídia de forma defensiva e
 * ignora silenciosamente eventos que não reconhece (ex.: atualizações de
 * conexão). O formato exato dos campos de mídia (imageMessage/documentMessage/
 * audioMessage/videoMessage) é assumido a partir da documentação pública da
 * v2 — não testado contra uma instância real; se não reconhecer, loga o
 * payload bruto pra facilitar o ajuste em vez de falhar silenciosamente.
 */

interface MensagemEvolutionApi {
  key?: { remoteJid?: string; fromMe?: boolean };
  pushName?: string;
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

function extrairMidia(mensagem: MensagemEvolutionApi): { url: string; mimeType: string; nomeArquivo?: string } | null {
  const m = mensagem.message;
  if (!m) return null;
  const candidato = m.imageMessage ?? m.documentMessage ?? m.audioMessage ?? m.videoMessage;
  if (!candidato?.url || !candidato.mimetype) return null;
  return {
    url: candidato.url,
    mimeType: candidato.mimetype,
    nomeArquivo: m.documentMessage?.fileName,
  };
}

function extrairTelefone(mensagem: MensagemEvolutionApi): string | null {
  const jid = mensagem.key?.remoteJid;
  if (!jid) return null;
  return jid.split("@")[0]?.replace(/\D/g, "") || null;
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
    if (mensagem?.key?.fromMe) continue; // eco da própria mensagem enviada por nós
    const telefone = extrairTelefone(mensagem);
    const texto = extrairTexto(mensagem);
    const midia = extrairMidia(mensagem);
    if (!telefone || (!texto && !midia)) {
      if (telefone && mensagem.message && !texto && !midia) {
        // Tem mensagem mas não reconhecemos nem texto nem mídia — loga bruto pra ajustar extrairMidia/extrairTexto.
        console.warn("[webhook whatsapp] mensagem não reconhecida:", JSON.stringify(mensagem.message));
      }
      continue;
    }

    try {
      await registrarMensagemEntrada(config.empresaId, {
        telefone,
        texto: texto ?? undefined,
        midia: midia ?? undefined,
        nomeContato: mensagem.pushName,
      });
    } catch {
      // Uma mensagem malformada não deve derrubar o processamento das demais no mesmo payload.
    }
  }

  return NextResponse.json({ ok: true });
}
