import { NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { sugerirResumoRiscosPCP } from "@/server/services/pcp.service";

export async function POST() {
  try {
    const session = await requireSession(["ADMIN", "PRODUCAO"]);
    const resultado = await sugerirResumoRiscosPCP(session.empresaId);
    if ("erro" in resultado) {
      return NextResponse.json({ error: resultado.erro }, { status: 422 });
    }
    return NextResponse.json(resultado);
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
