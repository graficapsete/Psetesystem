import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { pararApontamento } from "@/server/services/pcp.service";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; etapaId: string }> },
) {
  try {
    const { id, etapaId } = await params;
    const session = await requireSession(["ADMIN", "PRODUCAO"]);
    const apontamento = await pararApontamento(session.empresaId, id, etapaId);
    return NextResponse.json(apontamento);
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
