import { randomUUID } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";

// Mesmo padrão de src/server/services/arquivos-arte.service.ts (upload local em uploads/),
// mas com limite mais conservador — mídia de WhatsApp costuma ser foto de celular, não
// arquivo de arte de produção — e classificação por tipo (IMAGEM/DOCUMENTO/AUDIO/VIDEO)
// pra saber como renderizar a bolha de mensagem.

const UPLOADS_ROOT = path.join(process.cwd(), "uploads");
const TAMANHO_MAXIMO_BYTES = 16 * 1024 * 1024; // 16MB — teto prático do WhatsApp pra maioria dos tipos
const EXTENSOES_PERMITIDAS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
  ".pdf",
  ".doc",
  ".docx",
  ".xls",
  ".xlsx",
  ".zip",
  ".mp3",
  ".ogg",
  ".oga",
  ".m4a",
  ".wav",
  ".mp4",
  ".mov",
  ".webm",
]);

const EXTENSAO_POR_MIME: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/gif": ".gif",
  "image/webp": ".webp",
  "application/pdf": ".pdf",
  "video/mp4": ".mp4",
  "video/webm": ".webm",
  "audio/mpeg": ".mp3",
  "audio/ogg": ".ogg",
  "audio/mp4": ".m4a",
};

export type TipoMidia = "IMAGEM" | "DOCUMENTO" | "AUDIO" | "VIDEO";

function classificarTipo(mimeType: string): TipoMidia {
  if (mimeType.startsWith("image/")) return "IMAGEM";
  if (mimeType.startsWith("audio/")) return "AUDIO";
  if (mimeType.startsWith("video/")) return "VIDEO";
  return "DOCUMENTO";
}

async function getConversaValidada(empresaId: string, conversaId: string) {
  const conversa = await prisma.conversa.findFirst({ where: { id: conversaId, empresaId } });
  if (!conversa) throw new Error("Conversa não encontrada");
  return conversa;
}

interface MetadataMidia {
  caminhoRelativo: string;
  nomeArquivo: string;
  mimeType: string;
  tamanhoBytes: number;
  tipo: TipoMidia;
}

/** Salva um arquivo enviado pelo vendedor (upload via composer) — só grava em disco, não cria a Mensagem. */
export async function uploadMidiaConversa(
  empresaId: string,
  conversaId: string,
  file: File,
): Promise<MetadataMidia> {
  await getConversaValidada(empresaId, conversaId);

  const extensao = path.extname(file.name).toLowerCase();
  if (!EXTENSOES_PERMITIDAS.has(extensao)) {
    throw new Error(`Tipo de arquivo não permitido: ${extensao || "desconhecido"}`);
  }
  if (file.size > TAMANHO_MAXIMO_BYTES) {
    throw new Error("Arquivo excede o tamanho máximo de 16MB");
  }

  const nomeArmazenado = `${randomUUID()}${extensao}`;
  const diretorio = path.join(UPLOADS_ROOT, empresaId, "conversas", conversaId);
  await mkdir(diretorio, { recursive: true });
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(diretorio, nomeArmazenado), buffer);

  const mimeType = file.type || "application/octet-stream";
  return {
    caminhoRelativo: path.join(empresaId, "conversas", conversaId, nomeArmazenado),
    nomeArquivo: file.name,
    mimeType,
    tamanhoBytes: file.size,
    tipo: classificarTipo(mimeType),
  };
}

/**
 * Salva mídia recebida via webhook da Evolution API (já baixada como Buffer a partir da
 * URL informada pela própria Evolution API). Formato do payload de origem é incerto — quem
 * chama essa função já fez a extração/download, ela só cuida do storage.
 */
export async function salvarMidiaRecebida(
  empresaId: string,
  conversaId: string,
  buffer: Buffer,
  mimeType: string,
  nomeArquivoSugerido?: string,
): Promise<MetadataMidia> {
  await getConversaValidada(empresaId, conversaId);

  if (buffer.byteLength > TAMANHO_MAXIMO_BYTES) {
    throw new Error("Mídia recebida excede o tamanho máximo de 16MB");
  }

  const extensao = EXTENSAO_POR_MIME[mimeType] ?? (nomeArquivoSugerido ? path.extname(nomeArquivoSugerido) : ".bin");
  const nomeArmazenado = `${randomUUID()}${extensao}`;
  const diretorio = path.join(UPLOADS_ROOT, empresaId, "conversas", conversaId);
  await mkdir(diretorio, { recursive: true });
  await writeFile(path.join(diretorio, nomeArmazenado), buffer);

  return {
    caminhoRelativo: path.join(empresaId, "conversas", conversaId, nomeArmazenado),
    nomeArquivo: nomeArquivoSugerido ?? nomeArmazenado,
    mimeType,
    tamanhoBytes: buffer.byteLength,
    tipo: classificarTipo(mimeType),
  };
}

export async function getMidiaConversaParaDownload(empresaId: string, conversaId: string, mensagemId: string) {
  await getConversaValidada(empresaId, conversaId);

  const mensagem = await prisma.mensagem.findFirst({ where: { id: mensagemId, conversaId } });
  if (!mensagem || !mensagem.midiaUrl) throw new Error("Mídia não encontrada");

  const caminho = path.join(UPLOADS_ROOT, mensagem.midiaUrl);
  return { mensagem, caminho };
}
