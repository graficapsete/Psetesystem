import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { getMidiaConversaParaDownload } from "@/server/services/conversa-midia.service";
import { lerArquivo } from "@/server/services/storage.service";

// Mesmo padrão de segurança de src/app/api/pcp/ordens/[id]/arquivos/[arquivoId]/route.ts:
// só tipos comprovadamente seguros pra abrir inline no navegador; o resto força download.
const EXTENSOES_SEGURAS_PARA_INLINE = new Set([".png", ".jpg", ".jpeg", ".gif", ".webp", ".pdf"]);

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; mensagemId: string }> },
) {
  try {
    const { id, mensagemId } = await params;
    const session = await requireSession(["ADMIN", "VENDEDOR"]);
    const { mensagem, ref } = await getMidiaConversaParaDownload(session.empresaId, id, mensagemId);
    const buffer = await lerArquivo(session.empresaId, ref);
    const nomeArquivo = mensagem.midiaNomeArquivo ?? "arquivo";
    const extensao = path.extname(nomeArquivo).toLowerCase();
    const disposicao = EXTENSOES_SEGURAS_PARA_INLINE.has(extensao) ? "inline" : "attachment";
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": disposicao === "inline" ? (mensagem.midiaMimeType ?? "application/octet-stream") : "application/octet-stream",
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
