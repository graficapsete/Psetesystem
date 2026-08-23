import { randomUUID } from "crypto";
import path from "path";
import { prisma } from "@/lib/prisma";
import {
  juntarCaminho,
  salvarArquivo,
  type RefArquivo,
} from "@/server/services/storage.service";
import { sanitizarNomeDrive } from "@/server/services/google-drive.service";

// Mesmo padrão de src/server/services/arquivos-arte.service.ts (storage.service cuida de
// Drive x disco), mas com limite mais conservador — mídia de WhatsApp costuma ser foto de
// celular, não arquivo de arte de produção — e classificação por tipo
// (IMAGEM/DOCUMENTO/AUDIO/VIDEO) pra saber como renderizar a bolha de mensagem.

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

// Include de cliente/lead pra nomear a pasta no Drive com quem é o contato, não só o id.
async function getConversaValidada(empresaId: string, conversaId: string) {
  const conversa = await prisma.conversa.findFirst({
    where: { id: conversaId, empresaId },
    include: {
      cliente: { select: { nome: true } },
      lead: { select: { nome: true } },
    },
  });
  if (!conversa) throw new Error("Conversa não encontrada");
  return conversa;
}

/**
 * Nome da pasta do contato no Drive. O telefone entra junto do nome de propósito: se o
 * contato for renomeado no CRM depois, a pasta antiga continua identificável.
 */
function nomePastaContato(conversa: {
  id: string;
  telefone: string | null;
  cliente: { nome: string } | null;
  lead: { nome: string } | null;
}): string {
  const nome = conversa.cliente?.nome ?? conversa.lead?.nome ?? "Sem nome";
  return sanitizarNomeDrive(`${nome} - ${conversa.telefone ?? conversa.id}`);
}

export interface MetadataMidia {
  caminhoRelativo: string;
  driveFileId: string | null;
  nomeArquivo: string;
  mimeType: string;
  tamanhoBytes: number;
  tipo: TipoMidia;
}

function caminhoRelativoDe(empresaId: string, conversaId: string, nomeArmazenado: string): string {
  return juntarCaminho(empresaId, "conversas", conversaId, nomeArmazenado);
}

/** Salva um arquivo enviado pelo vendedor (upload via composer) — só armazena, não cria a Mensagem. */
export async function uploadMidiaConversa(
  empresaId: string,
  conversaId: string,
  file: File,
): Promise<MetadataMidia> {
  const conversa = await getConversaValidada(empresaId, conversaId);

  const extensao = path.extname(file.name).toLowerCase();
  if (!EXTENSOES_PERMITIDAS.has(extensao)) {
    throw new Error(`Tipo de arquivo não permitido: ${extensao || "desconhecido"}`);
  }
  if (file.size > TAMANHO_MAXIMO_BYTES) {
    throw new Error("Arquivo excede o tamanho máximo de 16MB");
  }

  const nomeArmazenado = `${randomUUID()}${extensao}`;
  const mimeType = file.type || "application/octet-stream";
  const buffer = Buffer.from(await file.arrayBuffer());

  const { caminhoRelativo, driveFileId } = await salvarArquivo({
    empresaId,
    caminhoRelativo: caminhoRelativoDe(empresaId, conversaId, nomeArmazenado),
    nomeArquivo: file.name,
    conteudo: buffer,
    mimeType,
    destinoDrive: {
      idJaConhecido: conversa.driveFolderId,
      partes: ["Conversas", nomePastaContato(conversa)],
      persistirId: async (id) => {
        await prisma.conversa.update({ where: { id: conversaId }, data: { driveFolderId: id } });
      },
    },
  });

  return {
    caminhoRelativo,
    driveFileId,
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
  const conversa = await getConversaValidada(empresaId, conversaId);

  if (buffer.byteLength > TAMANHO_MAXIMO_BYTES) {
    throw new Error("Mídia recebida excede o tamanho máximo de 16MB");
  }

  const extensao = EXTENSAO_POR_MIME[mimeType] ?? (nomeArquivoSugerido ? path.extname(nomeArquivoSugerido) : ".bin");
  const nomeArmazenado = `${randomUUID()}${extensao}`;
  const nomeArquivo = nomeArquivoSugerido ?? nomeArmazenado;

  const { caminhoRelativo, driveFileId } = await salvarArquivo({
    empresaId,
    caminhoRelativo: caminhoRelativoDe(empresaId, conversaId, nomeArmazenado),
    nomeArquivo,
    conteudo: buffer,
    mimeType,
    destinoDrive: {
      idJaConhecido: conversa.driveFolderId,
      partes: ["Conversas", nomePastaContato(conversa)],
      persistirId: async (id) => {
        await prisma.conversa.update({ where: { id: conversaId }, data: { driveFolderId: id } });
      },
    },
  });

  return {
    caminhoRelativo,
    driveFileId,
    nomeArquivo,
    mimeType,
    tamanhoBytes: buffer.byteLength,
    tipo: classificarTipo(mimeType),
  };
}

export async function getMidiaConversaParaDownload(
  empresaId: string,
  conversaId: string,
  mensagemId: string,
): Promise<{ mensagem: { midiaNomeArquivo: string | null; midiaMimeType: string | null }; ref: RefArquivo }> {
  await getConversaValidada(empresaId, conversaId);

  const mensagem = await prisma.mensagem.findFirst({ where: { id: mensagemId, conversaId } });
  if (!mensagem || !mensagem.midiaUrl) throw new Error("Mídia não encontrada");

  return {
    mensagem,
    ref: { caminhoRelativo: mensagem.midiaUrl, driveFileId: mensagem.midiaDriveFileId },
  };
}
