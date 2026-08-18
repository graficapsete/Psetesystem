import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { custoFixoSchema } from "@/lib/validators/precificacao.schema";
import { createCustoFixo, listCustosFixos } from "@/server/services/precificacao.service";

export async function GET() {
  try {
    const session = await requireSession(["ADMIN", "FINANCEIRO"]);
    return NextResponse.json(await listCustosFixos(session.empresaId));
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireSession(["ADMIN"]);
    const body = await request.json().catch(() => null);
    const parsed = custoFixoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
    }
    const custoFixo = await createCustoFixo(session.empresaId, parsed.data);
    return NextResponse.json(custoFixo, { status: 201 });
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
