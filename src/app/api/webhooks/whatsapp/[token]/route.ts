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
 * esta rota tenta extrair telefone/texto/nome de forma defensiva e ignora
 * silenciosamente eventos que não reconhece (ex.: mensagens de mídia sem
 * texto, atualizações de conexão) — só processa mensagem de texto recebida.
 */

interface MensagemEvolutionApi {
  key?: { remoteJid?: string; fromMe?: boolean };
  pushName?: string;
  message?: {
    conversation?: string;
    extendedTextMessage?: { text?: string };
  };
}

function extrairTexto(mensagem: MensagemEvolutionApi): string | null {
  return mensagem.message?.conversation ?? mensagem.message?.extendedTextMessage?.text ?? null;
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
    if (!telefone || !texto) continue;

    try {
      await registrarMensagemEntrada(config.empresaId, {
        telefone,
        texto,
        nomeContato: mensagem.pushName,
      });
    } catch {
      // Uma mensagem malformada não deve derrubar o processamento das demais no mesmo payload.
    }
  }

  return NextResponse.json({ ok: true });
}
