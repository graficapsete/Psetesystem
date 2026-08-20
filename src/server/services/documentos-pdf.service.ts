import { randomUUID } from "crypto";
import { mkdir, writeFile, unlink } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import { defaultsConfiguracaoDocumento, type TipoDocumentoPdf } from "@/lib/pdf/blocos";
import type { ConfiguracaoDocumentoInput } from "@/lib/validators/documento-pdf.schema";

const UPLOADS_ROOT = path.join(process.cwd(), "uploads", "documentos-pdf");
const TAMANHO_MAXIMO_BYTES = 5 * 1024 * 1024;

export interface ConfiguracaoDocumento {
  template: string;
  blocosVisiveis: Record<string, boolean>;
  ordemExtras: string[];
  tamanhoTexto: string;
  textoCabecalho: string | null;
  textoRodape: string | null;
  mostrarValoresPadrao: boolean;
  imagemFundo: { nomeArquivo: string; mimeType: string } | null;
}

export async function getConfiguracaoDocumento(
  empresaId: string,
  tipo: TipoDocumentoPdf,
): Promise<ConfiguracaoDocumento> {
  const config = await prisma.configuracaoDocumentoPdf.findUnique({
    where: { empresaId_tipo: { empresaId, tipo } },
  });
  if (!config) return defaultsConfiguracaoDocumento(tipo);

  return {
    template: config.template,
    blocosVisiveis: config.blocosVisiveis as Record<string, boolean>,
    ordemExtras: config.ordemExtras as string[],
    tamanhoTexto: config.tamanhoTexto,
    textoCabecalho: config.textoCabecalho,
    textoRodape: config.textoRodape,
    mostrarValoresPadrao: config.mostrarValoresPadrao,
    imagemFundo:
      config.imagemFundoArmazenado && config.imagemFundoNome && config.imagemFundoMimeType
        ? { nomeArquivo: config.imagemFundoNome, mimeType: config.imagemFundoMimeType }
        : null,
  };
}

export async function salvarConfiguracaoDocumento(
  empresaId: string,
  tipo: TipoDocumentoPdf,
  data: ConfiguracaoDocumentoInput,
) {
  const campos = {
    template: data.template,
    blocosVisiveis: data.blocosVisiveis,
    ordemExtras: data.ordemExtras,
    tamanhoTexto: data.tamanhoTexto,
    textoCabecalho: data.textoCabecalho || null,
    textoRodape: data.textoRodape || null,
    mostrarValoresPadrao: data.mostrarValoresPadrao,
  };
  return prisma.configuracaoDocumentoPdf.upsert({
    where: { empresaId_tipo: { empresaId, tipo } },
    create: { empresaId, tipo, ...campos },
    update: campos,
  });
}

/** Garante que exista uma linha de configuração para poder gravar a imagem de fundo mesmo sem config prévia salva. */
async function getOuCriarConfig(empresaId: string, tipo: TipoDocumentoPdf) {
  const existente = await prisma.configuracaoDocumentoPdf.findUnique({
    where: { empresaId_tipo: { empresaId, tipo } },
  });
  if (existente) return existente;
  const defaults = defaultsConfiguracaoDocumento(tipo);
  return prisma.configuracaoDocumentoPdf.create({
    data: {
      empresaId,
      tipo,
      template: defaults.template,
      blocosVisiveis: defaults.blocosVisiveis,
      ordemExtras: defaults.ordemExtras,
      tamanhoTexto: defaults.tamanhoTexto,
      mostrarValoresPadrao: defaults.mostrarValoresPadrao,
    },
  });
}

export async function uploadImagemFundo(empresaId: string, tipo: TipoDocumentoPdf, file: File) {
  if (!file.type.startsWith("image/png")) {
    throw new Error("A imagem de fundo precisa ser um arquivo PNG");
  }
  if (file.size > TAMANHO_MAXIMO_BYTES) {
    throw new Error("Imagem excede o tamanho máximo de 5MB");
  }

  const config = await getOuCriarConfig(empresaId, tipo);

  // remove o arquivo anterior antes de salvar o novo, se houver
  if (config.imagemFundoArmazenado) {
    await unlink(path.join(UPLOADS_ROOT, empresaId, config.imagemFundoArmazenado)).catch(() => {});
  }

  const nomeArmazenado = `${randomUUID()}.png`;
  const diretorio = path.join(UPLOADS_ROOT, empresaId);
  await mkdir(diretorio, { recursive: true });
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(diretorio, nomeArmazenado), buffer);

  return prisma.configuracaoDocumentoPdf.update({
    where: { id: config.id },
    data: {
      imagemFundoNome: file.name,
      imagemFundoArmazenado: nomeArmazenado,
      imagemFundoMimeType: file.type,
    },
  });
}

export async function removerImagemFundo(empresaId: string, tipo: TipoDocumentoPdf) {
  const config = await prisma.configuracaoDocumentoPdf.findUnique({
    where: { empresaId_tipo: { empresaId, tipo } },
  });
  if (!config?.imagemFundoArmazenado) return;

  await unlink(path.join(UPLOADS_ROOT, empresaId, config.imagemFundoArmazenado)).catch(() => {});
  await prisma.configuracaoDocumentoPdf.update({
    where: { id: config.id },
    data: { imagemFundoNome: null, imagemFundoArmazenado: null, imagemFundoMimeType: null },
  });
}

export async function getImagemFundoParaDownload(empresaId: string, tipo: TipoDocumentoPdf) {
  const config = await prisma.configuracaoDocumentoPdf.findUnique({
    where: { empresaId_tipo: { empresaId, tipo } },
  });
  if (!config?.imagemFundoArmazenado || !config.imagemFundoNome || !config.imagemFundoMimeType) {
    throw new Error("Esta configuração não tem imagem de fundo");
  }
  return {
    nomeArquivo: config.imagemFundoNome,
    mimeType: config.imagemFundoMimeType,
    caminho: path.join(UPLOADS_ROOT, empresaId, config.imagemFundoArmazenado),
  };
}

/** Usado pelos renderizadores de PDF (server) para embutir a imagem como data URI. */
export async function getImagemFundoBase64(empresaId: string, tipo: TipoDocumentoPdf): Promise<string | null> {
  const config = await prisma.configuracaoDocumentoPdf.findUnique({
    where: { empresaId_tipo: { empresaId, tipo } },
  });
  if (!config?.imagemFundoArmazenado || !config.imagemFundoMimeType) return null;

  const { readFile } = await import("fs/promises");
  try {
    const buffer = await readFile(path.join(UPLOADS_ROOT, empresaId, config.imagemFundoArmazenado));
    return `data:${config.imagemFundoMimeType};base64,${buffer.toString("base64")}`;
  } catch {
    return null;
  }
}
