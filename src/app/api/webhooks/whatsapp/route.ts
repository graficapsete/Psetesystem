import { NextRequest, NextResponse } from "next/server";

/**
 * Stub do webhook de WhatsApp — estrutura pronta para plugar um provedor
 * (Meta Cloud API, Twilio, Z-API etc.) mais tarde. Hoje só documenta o
 * formato esperado e responde 501, sem enviar/receber mensagens de verdade.
 *
 * Formato de payload esperado (mensagem recebida), a ser adaptado ao
 * provedor escolhido:
 * {
 *   "empresaId": "...",
 *   "telefone": "+55...",
 *   "conteudo": "texto da mensagem",
 *   "identificadorExterno": "id da conversa no provedor"
 * }
 *
 * Quando um provedor for integrado, este handler deve:
 * 1. Validar a assinatura/token do provedor.
 * 2. Encontrar ou criar a Conversa (canal=WHATSAPP, identificadorExterno).
 * 3. Criar a Mensagem (direcao=ENTRADA).
 * 4. Opcionalmente vincular a um Lead/Oportunidade existente pelo telefone.
 */
export async function POST(_request: NextRequest) {
  return NextResponse.json(
    {
      error: "Integração com WhatsApp ainda não configurada",
      info: "Endpoint reservado para um provedor (Meta Cloud API, Twilio, Z-API...). Consulte o código-fonte para o formato de payload esperado.",
    },
    { status: 501 },
  );
}

export async function GET() {
  return NextResponse.json({ status: "stub", integrado: false });
}
