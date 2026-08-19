import { randomUUID } from "crypto";
import { mkdir, writeFile, unlink } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";

const UPLOADS_ROOT = path.join(process.cwd(), "uploads");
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

async function getOrdemValidada(empresaId: string, ordemProducaoId: string) {
  const ordem = await prisma.ordemProducao.findFirst({ where: { id: ordemProducaoId, empresaId } });
  if (!ordem) throw new Error("Ordem de produção não encontrada");
  return ordem;
}

export async function uploadArquivoArte(
  empresaId: string,
  ordemProducaoId: string,
  file: File,
  enviadoPorId: string,
) {
  await getOrdemValidada(empresaId, ordemProducaoId);

  const extensao = extensaoDe(file.name);
  if (!EXTENSOES_PERMITIDAS.has(extensao)) {
    throw new Error(`Tipo de arquivo não permitido: ${extensao || "desconhecido"}`);
  }
  if (file.size > TAMANHO_MAXIMO_BYTES) {
    throw new Error("Arquivo excede o tamanho máximo de 50MB");
  }

  const nomeArmazenado = `${randomUUID()}${extensao}`;
  const diretorio = path.join(UPLOADS_ROOT, empresaId, ordemProducaoId);
  await mkdir(diretorio, { recursive: true });
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(diretorio, nomeArmazenado), buffer);

  return prisma.arquivoArte.create({
    data: {
      ordemProducaoId,
      nomeArquivo: file.name,
      nomeArmazenado,
      mimeType: file.type || "application/octet-stream",
      tamanhoBytes: file.size,
      enviadoPorId,
    },
  });
}

export async function getArquivoArteParaDownload(
  empresaId: string,
  ordemProducaoId: string,
  arquivoId: string,
) {
  await getOrdemValidada(empresaId, ordemProducaoId);

  const arquivo = await prisma.arquivoArte.findFirst({
    where: { id: arquivoId, ordemProducaoId },
  });
  if (!arquivo) throw new Error("Arquivo não encontrado");

  const caminho = path.join(UPLOADS_ROOT, empresaId, ordemProducaoId, arquivo.nomeArmazenado);
  return { arquivo, caminho };
}

export async function deletarArquivoArte(empresaId: string, ordemProducaoId: string, arquivoId: string) {
  await getOrdemValidada(empresaId, ordemProducaoId);

  const arquivo = await prisma.arquivoArte.findFirst({
    where: { id: arquivoId, ordemProducaoId },
  });
  if (!arquivo) throw new Error("Arquivo não encontrado");

  await prisma.arquivoArte.delete({ where: { id: arquivo.id } });

  const caminho = path.join(UPLOADS_ROOT, empresaId, ordemProducaoId, arquivo.nomeArmazenado);
  await unlink(caminho).catch(() => {});
}

/** Lista os arquivos de arte de várias ordens (já escopadas por empresa) para empacotar em um .zip. */
export async function listArquivosArteParaZip(empresaId: string, ordemProducaoIds: string[]) {
  const arquivos = await prisma.arquivoArte.findMany({
    where: { ordemProducaoId: { in: ordemProducaoIds }, ordemProducao: { empresaId } },
    include: { ordemProducao: { select: { numero: true } } },
  });

  return arquivos.map((arquivo) => ({
    caminho: path.join(UPLOADS_ROOT, empresaId, arquivo.ordemProducaoId, arquivo.nomeArmazenado),
    nomeNoZip: `OP-${arquivo.ordemProducao.numero}/${arquivo.nomeArquivo}`,
  }));
}
