import "server-only";
import { mkdir, readFile, unlink, writeFile } from "fs/promises";
import { createReadStream } from "fs";
import { Readable } from "stream";
import path from "path";
import {
  baixarArquivo,
  baixarArquivoStream,
  enviarArquivo,
  garantirPastaRaiz,
  moverParaLixeira,
  paraDriveConfig,
  registrarErroDrive,
  resolverCaminhoPastas,
} from "./google-drive.service";

/**
 * Camada única de armazenamento de arquivo: tenta o Google Drive e cai pro disco local
 * (uploads/) quando o Drive está desligado, não configurado ou fora do ar.
 *
 * Toda a política de fallback vive aqui — os serviços que chamam não sabem (nem precisam
 * saber) onde o arquivo acabou parando. Regra que não pode ser quebrada: **nada aqui lança
 * por causa do Drive**. Falha de Drive vira gravação em disco; o sistema segue funcionando
 * exatamente como funcionava antes da integração existir.
 *
 * Só os arquivos de arte (ArquivoArte) e as mídias de conversa (Mensagem) passam por aqui.
 * Anexos de orçamento, notas fiscais e imagem de fundo de PDF continuam gravando direto em
 * disco nos seus próprios serviços.
 */

export const UPLOADS_ROOT = path.join(process.cwd(), "uploads");

/**
 * Monta caminho relativo sempre com "/". Não usar path.join pra isso: no Windows ele gera
 * "\", que ia parar cifrado no banco (Mensagem.midiaUrl) e não resolveria no container Linux.
 */
export function juntarCaminho(...partes: string[]): string {
  return partes.filter(Boolean).join("/");
}

export function caminhoAbsolutoLocal(caminhoRelativo: string): string {
  return path.join(UPLOADS_ROOT, ...caminhoRelativo.split("/"));
}

/** Onde um arquivo mora. driveFileId nulo/ausente = disco local (todo arquivo antigo é assim). */
export interface RefArquivo {
  caminhoRelativo: string;
  driveFileId?: string | null;
}

export interface DestinoDrive {
  /** Id de pasta já salvo no banco (OrdemProducao.driveFolderId / Conversa.driveFolderId). */
  idJaConhecido: string | null;
  /** Caminho de pastas a partir da raiz, ex.: ["Artes", "OS 12 - Gráfica Alfa"]. */
  partes: string[];
  /** Persiste o id recém-criado pra não refazer o find-or-create no próximo upload. */
  persistirId: (id: string) => Promise<void>;
}

export interface ResultadoArmazenamento {
  caminhoRelativo: string;
  /** null = caiu no fallback e o arquivo está em disco. */
  driveFileId: string | null;
}

async function gravarLocal(caminhoRelativo: string, conteudo: Buffer): Promise<void> {
  const destino = caminhoAbsolutoLocal(caminhoRelativo);
  await mkdir(path.dirname(destino), { recursive: true });
  await writeFile(destino, conteudo);
}

/**
 * Salva o arquivo. Tenta o Drive primeiro; qualquer problema (desligado, sem credencial,
 * cota estourada, rede fora) cai pro disco e devolve driveFileId null. Só lança se o disco
 * também falhar — aí é problema de infra de verdade.
 *
 * Quando o Drive dá certo, **não** fica cópia local: um dos objetivos da integração é
 * justamente aliviar o disco do VPS.
 */
export async function salvarArquivo(params: {
  empresaId: string;
  caminhoRelativo: string;
  nomeArquivo: string;
  conteudo: Buffer;
  mimeType: string;
  destinoDrive: DestinoDrive;
}): Promise<ResultadoArmazenamento> {
  const { empresaId, caminhoRelativo, nomeArquivo, conteudo, mimeType, destinoDrive } = params;

  const config = await paraDriveConfig(empresaId);
  if (!config) {
    await gravarLocal(caminhoRelativo, conteudo);
    return { caminhoRelativo, driveFileId: null };
  }

  try {
    let pastaId = destinoDrive.idJaConhecido;

    if (!pastaId) {
      const raiz = await garantirPastaRaiz(empresaId, config);
      if (!raiz.success || !raiz.data) throw new ErroDrive(raiz.error, raiz.codigo);

      const pasta = await resolverCaminhoPastas(config, raiz.data, destinoDrive.partes);
      if (!pasta.success || !pasta.data) throw new ErroDrive(pasta.error, pasta.codigo);

      pastaId = pasta.data;
      await destinoDrive.persistirId(pastaId).catch(() => {});
    }

    const envio = await enviarArquivo(config, { nome: nomeArquivo, mimeType, conteudo, pastaId });
    if (!envio.success || !envio.data) throw new ErroDrive(envio.error, envio.codigo);

    await registrarErroDrive(empresaId, null);
    return { caminhoRelativo, driveFileId: envio.data.id };
  } catch (error) {
    const motivo = error instanceof ErroDrive ? error.message : "Falha inesperada ao enviar ao Google Drive";
    console.error(`[storage] Drive indisponível, gravando em disco: ${motivo}`);
    if (error instanceof ErroDrive && error.codigo === "REAUTENTICAR") {
      await registrarErroDrive(empresaId, motivo);
    }
    await gravarLocal(caminhoRelativo, conteudo);
    return { caminhoRelativo, driveFileId: null };
  }
}

class ErroDrive extends Error {
  codigo?: string;
  constructor(mensagem: string | undefined, codigo: string | undefined) {
    super(mensagem ?? "Erro no Google Drive");
    this.codigo = codigo;
  }
}

/**
 * Lê o arquivo inteiro. Sem driveFileId o comportamento é byte a byte igual ao de antes da
 * integração — que é o que mantém todo arquivo antigo funcionando pra sempre.
 */
export async function lerArquivo(empresaId: string, ref: RefArquivo): Promise<Buffer> {
  if (ref.driveFileId) {
    const config = await paraDriveConfig(empresaId);
    if (config) {
      const resultado = await baixarArquivo(config, ref.driveFileId);
      if (resultado.success && resultado.data) return resultado.data;
      console.error(`[storage] Falha ao baixar do Drive (${ref.driveFileId}): ${resultado.error}`);
    }
    // Última tentativa em disco: cobre o caso de existir uma cópia local antiga do arquivo.
    try {
      return await readFile(caminhoAbsolutoLocal(ref.caminhoRelativo));
    } catch {
      throw new Error("Arquivo não encontrado");
    }
  }

  try {
    return await readFile(caminhoAbsolutoLocal(ref.caminhoRelativo));
  } catch {
    throw new Error("Arquivo não encontrado");
  }
}

/**
 * Stream que só abre o arquivo quando alguém começa a ler — o zip de artes enfileira dezenas
 * de entradas de uma vez, e abrir todas as conexões com o Drive de cara estouraria em timeout.
 * Readable.from com gerador async não executa nada até o consumidor puxar o primeiro chunk.
 *
 * Erro vira entrada vazia + log, preservando o comportamento atual do zip: um arquivo que
 * sumiu não pode derrubar o download inteiro.
 */
export function abrirLeituraPreguicosa(empresaId: string, ref: RefArquivo): Readable {
  async function* gerar() {
    try {
      if (ref.driveFileId) {
        const config = await paraDriveConfig(empresaId);
        if (config) {
          const resultado = await baixarArquivoStream(config, ref.driveFileId);
          if (resultado.success && resultado.data) {
            // Reader explícito em vez de for-await: o tipo DOM de ReadableStream não declara
            // Symbol.asyncIterator, mesmo o Node 22 suportando em runtime.
            const leitor = resultado.data.getReader();
            try {
              while (true) {
                const { done, value } = await leitor.read();
                if (done) break;
                if (value) yield value;
              }
            } finally {
              leitor.releaseLock();
            }
            return;
          }
          console.error(`[storage] Falha ao abrir stream do Drive (${ref.driveFileId}): ${resultado.error}`);
        }
      }
      yield* createReadStream(caminhoAbsolutoLocal(ref.caminhoRelativo));
    } catch (error) {
      console.error(`[storage] Arquivo ignorado no empacotamento (${ref.caminhoRelativo}):`, error);
    }
  }
  return Readable.from(gerar());
}

/** Best-effort: nunca lança. Um arquivo órfão é tolerável; uma exclusão que quebra a tela não. */
export async function apagarArquivo(empresaId: string, ref: RefArquivo): Promise<void> {
  if (ref.driveFileId) {
    const config = await paraDriveConfig(empresaId);
    if (config) {
      const resultado = await moverParaLixeira(config, ref.driveFileId);
      if (!resultado.success) {
        console.error(`[storage] Falha ao remover do Drive (${ref.driveFileId}): ${resultado.error}`);
      }
    }
  }
  await unlink(caminhoAbsolutoLocal(ref.caminhoRelativo)).catch(() => {});
}
