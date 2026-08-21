import { NextRequest, NextResponse } from "next/server";

/**
 * Rota antiga, mantida só para não quebrar quem já tinha essa URL salva em
 * algum lugar. A integração real (Evolution API) usa uma URL por empresa,
 * gerada automaticamente ao conectar em Configurações > WhatsApp:
 * /api/webhooks/whatsapp/{token} — veja src/app/api/webhooks/whatsapp/[token]/route.ts.
 */
export async function POST(_request: NextRequest) {
  return NextResponse.json(
    {
      error: "URL de webhook desatualizada",
      info: "Conecte o WhatsApp em Configurações > WhatsApp para gerar a URL correta (com token da empresa).",
    },
    { status: 404 },
  );
}

export async function GET() {
  return NextResponse.json({ status: "url_desatualizada" });
}
