import { readFile } from "fs/promises";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { getNotaFiscalArquivoParaDownload } from "@/server/services/notas-fiscais.service";

// mesma trava de segurança usada no download de arquivos de orçamento: força
// "attachment" para extensões não whitelisted, já que mimeType vem do upload
// original (não confiável) e um SVG malicioso servido inline seria um vetor de XSS.
const EXTENSOES_SEGURAS_PARA_INLINE = new Set([".png", ".jpg", ".jpeg", ".pdf"]);

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession(["ADMIN", "FINANCEIRO", "VENDEDOR"]);
    const { nomeArquivo, mimeType, caminho } = await getNotaFiscalArquivoParaDownload(session.empresaId, id);
    const buffer = await readFile(caminho);
    const extensao = path.extname(nomeArquivo).toLowerCase();
    const disposicao = EXTENSOES_SEGURAS_PARA_INLINE.has(extensao) ? "inline" : "attachment";
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": disposicao === "inline" ? mimeType : "application/octet-stream",
        "Content-Disposition": `${disposicao}; filename="${encodeURIComponent(nomeArquivo)}"`,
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
