import { Readable } from "stream";
import { NextRequest, NextResponse } from "next/server";
import { ZipArchive } from "archiver";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { listArquivosArteParaZip } from "@/server/services/arquivos-arte.service";

export async function GET(request: NextRequest) {
  try {
    const session = await requireSession(["ADMIN", "PRODUCAO"]);
    const ordensParam = request.nextUrl.searchParams.get("ordens");
    const ordemIds = ordensParam ? ordensParam.split(",").filter(Boolean) : [];
    if (ordemIds.length === 0) {
      return NextResponse.json({ error: "Nenhuma ordem de produção selecionada" }, { status: 400 });
    }

    const arquivos = await listArquivosArteParaZip(session.empresaId, ordemIds);
    if (arquivos.length === 0) {
      return NextResponse.json({ error: "Nenhum arquivo de arte encontrado para as ordens selecionadas" }, { status: 404 });
    }

    const archive = new ZipArchive({ zlib: { level: 6 } });
    for (const arquivo of arquivos) {
      archive.file(arquivo.caminho, { name: arquivo.nomeNoZip });
    }
    archive.finalize();

    const webStream = Readable.toWeb(archive) as ReadableStream;
    return new NextResponse(webStream, {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="arquivos-arte-${Date.now()}.zip"`,
      },
    });
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
