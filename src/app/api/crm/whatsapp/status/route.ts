import { NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { atualizarStatusConexao } from "@/server/services/whatsapp.service";

export async function GET() {
  try {
    const session = await requireSession(["ADMIN"]);
    return NextResponse.json(await atualizarStatusConexao(session.empresaId));
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
