import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { listOrdensPorMaterial } from "@/server/services/bobinas.service";

export async function GET(request: NextRequest) {
  try {
    const session = await requireSession(["ADMIN", "PRODUCAO"]);
    const insumoId = request.nextUrl.searchParams.get("insumoId");
    if (!insumoId) return NextResponse.json({ error: "Informe o material (insumoId)" }, { status: 400 });
    const resultado = await listOrdensPorMaterial(session.empresaId, insumoId);
    return NextResponse.json(resultado);
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
