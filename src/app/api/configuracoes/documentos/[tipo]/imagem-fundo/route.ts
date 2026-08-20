import { readFile } from "fs/promises";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { TIPOS_DOCUMENTO_PDF } from "@/lib/validators/documento-pdf.schema";
import {
  uploadImagemFundo,
  removerImagemFundo,
  getImagemFundoParaDownload,
} from "@/server/services/documentos-pdf.service";
import { registrarEvento } from "@/server/services/auditoria.service";
import type { TipoDocumentoPdf } from "@/lib/pdf/blocos";

function validarTipo(tipo: string): tipo is TipoDocumentoPdf {
  return (TIPOS_DOCUMENTO_PDF as readonly string[]).includes(tipo);
}

export async function GET(_request: NextRequest, { params }: { params: Promise<{ tipo: string }> }) {
  try {
    const { tipo } = await params;
    const session = await requireSession(["ADMIN"]);
    if (!validarTipo(tipo)) return NextResponse.json({ error: "Tipo de documento inválido" }, { status: 400 });

    const { nomeArquivo, mimeType, caminho } = await getImagemFundoParaDownload(session.empresaId, tipo);
    const buffer = await readFile(caminho);
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": mimeType,
        "Content-Disposition": `inline; filename="${encodeURIComponent(nomeArquivo)}"`,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error) return NextResponse.json({ error: error.message }, { status: 404 });
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ tipo: string }> }) {
  try {
    const { tipo } = await params;
    const session = await requireSession(["ADMIN"]);
    if (!validarTipo(tipo)) return NextResponse.json({ error: "Tipo de documento inválido" }, { status: 400 });

    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Nenhum arquivo enviado" }, { status: 400 });
    }

    await uploadImagemFundo(session.empresaId, tipo, file);
    await registrarEvento({
      empresaId: session.empresaId,
      usuarioId: session.usuario.id,
      usuarioNome: session.usuario.nome,
      acao: "ATUALIZAR",
      entidade: "ConfiguracaoDocumentoPdf",
      descricao: `Definiu imagem de fundo do PDF de ${tipo === "ORCAMENTO" ? "orçamento" : "ordem de produção"}`,
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ tipo: string }> }) {
  try {
    const { tipo } = await params;
    const session = await requireSession(["ADMIN"]);
    if (!validarTipo(tipo)) return NextResponse.json({ error: "Tipo de documento inválido" }, { status: 400 });

    await removerImagemFundo(session.empresaId, tipo);
    await registrarEvento({
      empresaId: session.empresaId,
      usuarioId: session.usuario.id,
      usuarioNome: session.usuario.nome,
      acao: "ATUALIZAR",
      entidade: "ConfiguracaoDocumentoPdf",
      descricao: `Removeu a imagem de fundo do PDF de ${tipo === "ORCAMENTO" ? "orçamento" : "ordem de produção"}`,
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
