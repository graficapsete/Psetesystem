import { NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { atualizarQrCode } from "@/server/services/whatsapp.service";

export async function GET() {
  try {
    const session = await requireSession(["ADMIN"]);
    const qr = await atualizarQrCode(session.empresaId);
    return NextResponse.json({ qr });
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
