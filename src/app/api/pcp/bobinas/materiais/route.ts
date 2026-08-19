import { NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { listMateriaisComBobina } from "@/server/services/bobinas.service";

export async function GET() {
  try {
    const session = await requireSession(["ADMIN", "PRODUCAO"]);
    const materiais = await listMateriaisComBobina(session.empresaId);
    return NextResponse.json(materiais);
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
