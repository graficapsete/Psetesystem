import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { listAuditLog } from "@/server/services/auditoria.service";

export async function GET(request: NextRequest) {
  try {
    const session = await requireSession(["ADMIN"]);
    const { searchParams } = new URL(request.url);
    const entidade = searchParams.get("entidade") || undefined;
    const busca = searchParams.get("busca") || undefined;
    const eventos = await listAuditLog(session.empresaId, { entidade, busca });
    return NextResponse.json(eventos);
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
