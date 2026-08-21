import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { getConfiguracaoWhatsApp, conectarWhatsApp } from "@/server/services/whatsapp.service";

export async function POST(request: NextRequest) {
  try {
    const session = await requireSession(["ADMIN"]);
    const config = await getConfiguracaoWhatsApp(session.empresaId);

    // Monta a URL do webhook a partir do host da própria requisição — não há domínio
    // fixo configurado no projeto. Se este app rodar só em localhost, a Evolution API
    // (rodando em outro servidor) não vai conseguir chamar esse endereço de volta;
    // nesse caso é preciso expor a aplicação publicamente (deploy ou túnel) antes de conectar.
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    const proto = request.headers.get("x-forwarded-proto") ?? "https";
    const webhookUrl = `${proto}://${host}/api/webhooks/whatsapp/${config.webhookToken}`;

    const qr = await conectarWhatsApp(session.empresaId, webhookUrl);
    return NextResponse.json({ qr, webhookUrl });
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
