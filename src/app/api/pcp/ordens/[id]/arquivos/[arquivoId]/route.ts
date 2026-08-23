import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { getArquivoArteParaDownload, deletarArquivoArte } from "@/server/services/arquivos-arte.service";
import { lerArquivo } from "@/server/services/storage.service";

// SVG pode conter <script> e é renderizado pelo navegador quando servido inline —
// força "attachment" para esses (e para tipos não reconhecidos) para não abrir
// caminho de XSS armazenado via upload de arte. mimeType vem do cliente (não confiável),
// então a checagem é pela extensão do nome de arquivo original.
const EXTENSOES_SEGURAS_PARA_INLINE = new Set([".png", ".jpg", ".jpeg", ".gif", ".webp", ".pdf"]);

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; arquivoId: string }> },
) {
  try {
    const { id, arquivoId } = await params;
    const session = await requireSession();
    const { arquivo, ref } = await getArquivoArteParaDownload(session.empresaId, id, arquivoId);
    const buffer = await lerArquivo(session.empresaId, ref);
    const extensao = path.extname(arquivo.nomeArquivo).toLowerCase();
    const disposicao = EXTENSOES_SEGURAS_PARA_INLINE.has(extensao) ? "inline" : "attachment";
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": disposicao === "inline" ? arquivo.mimeType : "application/octet-stream",
        "Content-Disposition": `${disposicao}; filename="${encodeURIComponent(arquivo.nomeArquivo)}"`,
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
