import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { getOrdemProducaoParaPdf, gerarLinkPublicoOrdemProducao } from "@/server/services/pcp.service";
import { renderOrdemProducaoPdf } from "@/lib/pdf/render-ordem-producao";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession(["ADMIN", "PRODUCAO"]);
    const ordem = await getOrdemProducaoParaPdf(session.empresaId, id);
    if (!ordem) return NextResponse.json({ error: "Ordem de produção não encontrada" }, { status: 404 });

    const token = await gerarLinkPublicoOrdemProducao(session.empresaId, id);
    const linkPublico = `${request.nextUrl.origin}/os/${token}`;

    const comValoresParam = request.nextUrl.searchParams.get("comValores");
    const mostrarValores = comValoresParam === null ? undefined : comValoresParam === "1";
    const sufixo = mostrarValores === true ? "completa" : mostrarValores === false ? "tecnica" : "";

    const buffer = await renderOrdemProducaoPdf(ordem, linkPublico, mostrarValores);
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="os-${ordem.numero}${sufixo ? `-${sufixo}` : ""}.pdf"`,
      },
    });
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
