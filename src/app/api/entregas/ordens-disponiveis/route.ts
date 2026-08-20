import { NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { listOrdensSemEntrega } from "@/server/services/entregas.service";

export async function GET() {
  try {
    const session = await requireSession(["ADMIN", "PRODUCAO"]);
    return NextResponse.json(await listOrdensSemEntrega(session.empresaId));
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
