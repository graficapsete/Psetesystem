import { randomUUID } from "crypto";
import { mkdir, writeFile, unlink } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import type { NotaFiscalInput } from "@/lib/validators/nota-fiscal.schema";

const UPLOADS_ROOT = path.join(process.cwd(), "uploads", "notas-fiscais");
const TAMANHO_MAXIMO_BYTES = 20 * 1024 * 1024;
const EXTENSOES_PERMITIDAS = new Set([".pdf", ".xml", ".png", ".jpg", ".jpeg"]);

function extensaoDe(nomeArquivo: string): string {
  return path.extname(nomeArquivo).toLowerCase();
}

export async function listNotasFiscais(empresaId: string, filtros?: { orcamentoId?: string }) {
  return prisma.notaFiscal.findMany({
    where: { empresaId, ...(filtros?.orcamentoId ? { orcamentoId: filtros.orcamentoId } : {}) },
    include: {
      orcamento: { select: { id: true, numero: true, cliente: { select: { nome: true } } } },
      contaReceber: { select: { id: true, descricao: true } },
      criadoPor: { select: { nome: true } },
    },
    orderBy: { criadoEm: "desc" },
  });
}

export async function criarNotaFiscal(
  empresaId: string,
  data: NotaFiscalInput,
  criadoPorId: string,
  file: File | null,
) {
  if (data.orcamentoId) {
    const orcamento = await prisma.orcamento.findFirst({ where: { id: data.orcamentoId, empresaId } });
    if (!orcamento) throw new Error("Orçamento não encontrado");
  }
  if (data.contaReceberId) {
    const conta = await prisma.contaReceber.findFirst({ where: { id: data.contaReceberId, empresaId } });
    if (!conta) throw new Error("Conta a receber não encontrada");
  }

  let arquivoData: {
    nomeArquivo: string;
    nomeArmazenado: string;
    mimeType: string;
    tamanhoBytes: number;
  } | null = null;

  if (file && file.size > 0) {
    const extensao = extensaoDe(file.name);
    if (!EXTENSOES_PERMITIDAS.has(extensao)) {
      throw new Error(`Tipo de arquivo não permitido: ${extensao || "desconhecido"}`);
    }
    if (file.size > TAMANHO_MAXIMO_BYTES) {
      throw new Error("Arquivo excede o tamanho máximo de 20MB");
    }
    const nomeArmazenado = `${randomUUID()}${extensao}`;
    const diretorio = path.join(UPLOADS_ROOT, empresaId);
    await mkdir(diretorio, { recursive: true });
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(path.join(diretorio, nomeArmazenado), buffer);
    arquivoData = {
      nomeArquivo: file.name,
      nomeArmazenado,
      mimeType: file.type || "application/octet-stream",
      tamanhoBytes: file.size,
    };
  }

  return prisma.notaFiscal.create({
    data: {
      empresaId,
      orcamentoId: data.orcamentoId || null,
      contaReceberId: data.contaReceberId || null,
      tipo: data.tipo,
      numero: data.numero,
      serie: data.serie || null,
      chaveAcesso: data.chaveAcesso || null,
      valorCentavos: data.valorCentavos,
      dataEmissao: new Date(data.dataEmissao),
      observacoes: data.observacoes || null,
      criadoPorId,
      ...arquivoData,
    },
    include: {
      orcamento: { select: { id: true, numero: true, cliente: { select: { nome: true } } } },
      contaReceber: { select: { id: true, descricao: true } },
      criadoPor: { select: { nome: true } },
    },
  });
}

export async function cancelarNotaFiscal(empresaId: string, id: string) {
  const nota = await prisma.notaFiscal.findFirst({ where: { id, empresaId } });
  if (!nota) throw new Error("Nota fiscal não encontrada");
  return prisma.notaFiscal.update({ where: { id }, data: { status: "CANCELADA" } });
}

export async function deletarNotaFiscal(empresaId: string, id: string) {
  const nota = await prisma.notaFiscal.findFirst({ where: { id, empresaId } });
  if (!nota) throw new Error("Nota fiscal não encontrada");
  await prisma.notaFiscal.delete({ where: { id } });
  if (nota.nomeArmazenado) {
    const caminho = path.join(UPLOADS_ROOT, empresaId, nota.nomeArmazenado);
    await unlink(caminho).catch(() => {});
  }
  return nota;
}

export async function getNotaFiscalArquivoParaDownload(empresaId: string, id: string) {
  const nota = await prisma.notaFiscal.findFirst({ where: { id, empresaId } });
  if (!nota) throw new Error("Nota fiscal não encontrada");
  if (!nota.nomeArmazenado || !nota.nomeArquivo || !nota.mimeType) {
    throw new Error("Esta nota não tem arquivo anexado");
  }
  const caminho = path.join(UPLOADS_ROOT, empresaId, nota.nomeArmazenado);
  return {
    nomeArquivo: nota.nomeArquivo,
    mimeType: nota.mimeType,
    caminho,
  };
}
