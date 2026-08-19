import { randomUUID } from "crypto";
import { mkdir, writeFile, unlink } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";

const UPLOADS_ROOT = path.join(process.cwd(), "uploads", "orcamentos");
const TAMANHO_MAXIMO_BYTES = 50 * 1024 * 1024;
const EXTENSOES_PERMITIDAS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
  ".svg",
  ".pdf",
  ".ai",
  ".eps",
  ".cdr",
  ".psd",
  ".zip",
]);

function extensaoDe(nomeArquivo: string): string {
  return path.extname(nomeArquivo).toLowerCase();
}

async function getOrcamentoValidado(empresaId: string, orcamentoId: string) {
  const orcamento = await prisma.orcamento.findFirst({ where: { id: orcamentoId, empresaId } });
  if (!orcamento) throw new Error("Orçamento não encontrado");
  return orcamento;
}

export async function uploadOrcamentoArquivo(
  empresaId: string,
  orcamentoId: string,
  tipo: "VISUALIZACAO" | "PRODUCAO",
  file: File,
  enviadoPorId: string,
) {
  await getOrcamentoValidado(empresaId, orcamentoId);

  const extensao = extensaoDe(file.name);
  if (!EXTENSOES_PERMITIDAS.has(extensao)) {
    throw new Error(`Tipo de arquivo não permitido: ${extensao || "desconhecido"}`);
  }
  if (file.size > TAMANHO_MAXIMO_BYTES) {
    throw new Error("Arquivo excede o tamanho máximo de 50MB");
  }

  const nomeArmazenado = `${randomUUID()}${extensao}`;
  const diretorio = path.join(UPLOADS_ROOT, empresaId, orcamentoId);
  await mkdir(diretorio, { recursive: true });
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(diretorio, nomeArmazenado), buffer);

  return prisma.orcamentoArquivo.create({
    data: {
      orcamentoId,
      tipo,
      nomeArquivo: file.name,
      nomeArmazenado,
      mimeType: file.type || "application/octet-stream",
      tamanhoBytes: file.size,
      enviadoPorId,
    },
  });
}

export async function getOrcamentoArquivoParaDownload(empresaId: string, orcamentoId: string, arquivoId: string) {
  await getOrcamentoValidado(empresaId, orcamentoId);

  const arquivo = await prisma.orcamentoArquivo.findFirst({
    where: { id: arquivoId, orcamentoId },
  });
  if (!arquivo) throw new Error("Arquivo não encontrado");

  const caminho = path.join(UPLOADS_ROOT, empresaId, orcamentoId, arquivo.nomeArmazenado);
  return { arquivo, caminho };
}

export async function deletarOrcamentoArquivo(empresaId: string, orcamentoId: string, arquivoId: string) {
  await getOrcamentoValidado(empresaId, orcamentoId);

  const arquivo = await prisma.orcamentoArquivo.findFirst({
    where: { id: arquivoId, orcamentoId },
  });
  if (!arquivo) throw new Error("Arquivo não encontrado");

  await prisma.orcamentoArquivo.delete({ where: { id: arquivo.id } });

  const caminho = path.join(UPLOADS_ROOT, empresaId, orcamentoId, arquivo.nomeArmazenado);
  await unlink(caminho).catch(() => {});
}
