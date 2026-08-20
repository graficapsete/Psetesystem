import { NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { listAlertas } from "@/server/services/notificacoes.service";

export async function GET() {
  try {
    const session = await requireSession();
    const alertas = await listAlertas(session.empresaId, session.papel);
    return NextResponse.json(alertas);
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
