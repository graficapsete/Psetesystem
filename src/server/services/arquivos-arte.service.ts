import { randomUUID } from "crypto";
import path from "path";
import { prisma } from "@/lib/prisma";
import {
  apagarArquivo,
  juntarCaminho,
  salvarArquivo,
  type RefArquivo,
} from "@/server/services/storage.service";
import { sanitizarNomeDrive } from "@/server/services/google-drive.service";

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

/** Caminho relativo dentro de uploads/ — mesmo layout de sempre, pra arquivo antigo continuar resolvendo. */
function caminhoRelativoDe(empresaId: string, ordemProducaoId: string, nomeArmazenado: string): string {
  return juntarCaminho(empresaId, ordemProducaoId, nomeArmazenado);
}

// O include do orçamento/cliente é o que dá o nome da pasta no Drive ("OS 12 - Fulano");
// OrdemProducao não tem clienteId direto, ele vem pelo orçamento.
async function getOrdemValidada(empresaId: string, ordemProducaoId: string) {
  const ordem = await prisma.ordemProducao.findFirst({
    where: { id: ordemProducaoId, empresaId },
    include: { orcamento: { select: { cliente: { select: { nome: true } } } } },
  });
  if (!ordem) throw new Error("Ordem de produção não encontrada");
  return ordem;
}

function nomePastaOS(ordem: { numero: number; orcamento: { cliente: { nome: string } | null } | null }): string {
  const cliente = ordem.orcamento?.cliente?.nome;
  return sanitizarNomeDrive(cliente ? `OS ${ordem.numero} - ${cliente}` : `OS ${ordem.numero}`);
}

export async function uploadArquivoArte(
  empresaId: string,
  ordemProducaoId: string,
  file: File,
  enviadoPorId: string,
) {
  const ordem = await getOrdemValidada(empresaId, ordemProducaoId);

  const extensao = extensaoDe(file.name);
  if (!EXTENSOES_PERMITIDAS.has(extensao)) {
    throw new Error(`Tipo de arquivo não permitido: ${extensao || "desconhecido"}`);
  }
  if (file.size > TAMANHO_MAXIMO_BYTES) {
    throw new Error("Arquivo excede o tamanho máximo de 50MB");
  }

  const nomeArmazenado = `${randomUUID()}${extensao}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  const mimeType = file.type || "application/octet-stream";

  const { driveFileId } = await salvarArquivo({
    empresaId,
    caminhoRelativo: caminhoRelativoDe(empresaId, ordemProducaoId, nomeArmazenado),
    nomeArquivo: file.name,
    conteudo: buffer,
    mimeType,
    destinoDrive: {
      idJaConhecido: ordem.driveFolderId,
      partes: ["Artes", nomePastaOS(ordem)],
      persistirId: async (id) => {
        await prisma.ordemProducao.update({ where: { id: ordemProducaoId }, data: { driveFolderId: id } });
      },
    },
  });

  return prisma.arquivoArte.create({
    data: {
      ordemProducaoId,
      nomeArquivo: file.name,
      nomeArmazenado,
      driveFileId,
      mimeType,
      tamanhoBytes: file.size,
      enviadoPorId,
    },
  });
}

export async function getArquivoArteParaDownload(
  empresaId: string,
  ordemProducaoId: string,
  arquivoId: string,
): Promise<{ arquivo: { nomeArquivo: string; mimeType: string }; ref: RefArquivo }> {
  await getOrdemValidada(empresaId, ordemProducaoId);

  const arquivo = await prisma.arquivoArte.findFirst({
    where: { id: arquivoId, ordemProducaoId },
  });
  if (!arquivo) throw new Error("Arquivo não encontrado");

  return {
    arquivo,
    ref: {
      caminhoRelativo: caminhoRelativoDe(empresaId, ordemProducaoId, arquivo.nomeArmazenado),
      driveFileId: arquivo.driveFileId,
    },
  };
}

export async function deletarArquivoArte(empresaId: string, ordemProducaoId: string, arquivoId: string) {
  await getOrdemValidada(empresaId, ordemProducaoId);

  const arquivo = await prisma.arquivoArte.findFirst({
    where: { id: arquivoId, ordemProducaoId },
  });
  if (!arquivo) throw new Error("Arquivo não encontrado");

  await prisma.arquivoArte.delete({ where: { id: arquivo.id } });

  // Depois do banco, igual ao comportamento anterior: arquivo órfão em disco/Drive é
  // tolerável, linha órfã no banco não.
  await apagarArquivo(empresaId, {
    caminhoRelativo: caminhoRelativoDe(empresaId, ordemProducaoId, arquivo.nomeArmazenado),
    driveFileId: arquivo.driveFileId,
  });
}

/** Lista os arquivos de arte de várias ordens (já escopadas por empresa) para empacotar em um .zip. */
export async function listArquivosArteParaZip(empresaId: string, ordemProducaoIds: string[]) {
  const arquivos = await prisma.arquivoArte.findMany({
    where: { ordemProducaoId: { in: ordemProducaoIds }, ordemProducao: { empresaId } },
    include: { ordemProducao: { select: { numero: true } } },
  });

  return arquivos.map((arquivo) => ({
    ref: {
      caminhoRelativo: caminhoRelativoDe(empresaId, arquivo.ordemProducaoId, arquivo.nomeArmazenado),
      driveFileId: arquivo.driveFileId,
    } satisfies RefArquivo,
    nomeNoZip: `OP-${arquivo.ordemProducao.numero}/${arquivo.nomeArquivo}`,
  }));
}
