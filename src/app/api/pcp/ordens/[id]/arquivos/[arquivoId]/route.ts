import { readFile } from "fs/promises";
import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { getArquivoArteParaDownload, deletarArquivoArte } from "@/server/services/arquivos-arte.service";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; arquivoId: string }> },
) {
  try {
    const { id, arquivoId } = await params;
    const session = await requireSession();
    const { arquivo, caminho } = await getArquivoArteParaDownload(session.empresaId, id, arquivoId);
    const buffer = await readFile(caminho);
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": arquivo.mimeType,
        "Content-Disposition": `inline; filename="${encodeURIComponent(arquivo.nomeArquivo)}"`,
      },
    });
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error) return NextResponse.json({ error: error.message }, { status: 404 });
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; arquivoId: string }> },
) {
  try {
    const { id, arquivoId } = await params;
    const session = await requireSession(["ADMIN", "PRODUCAO"]);
    await deletarArquivoArte(session.empresaId, id, arquivoId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
