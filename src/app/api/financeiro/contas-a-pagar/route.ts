import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { contaPagarSchema } from "@/lib/validators/financeiro.schema";
import { createContaPagar, listContasPagar } from "@/server/services/financeiro.service";

export async function GET() {
  try {
    const session = await requireSession(["ADMIN", "FINANCEIRO"]);
    return NextResponse.json(await listContasPagar(session.empresaId));
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireSession(["ADMIN", "FINANCEIRO"]);
    const body = await request.json().catch(() => null);
    const parsed = contaPagarSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
    }
    const conta = await createContaPagar(session.empresaId, parsed.data);
    return NextResponse.json(conta, { status: 201 });
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
