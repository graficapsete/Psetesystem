import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { getOportunidade } from "@/server/services/crm.service";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession(["ADMIN", "VENDEDOR"]);
    const oportunidade = await getOportunidade(session.empresaId, id);
    if (!oportunidade) return NextResponse.json({ error: "Oportunidade não encontrada" }, { status: 404 });
    return NextResponse.json(oportunidade);
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
