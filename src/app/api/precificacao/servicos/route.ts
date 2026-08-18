import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { servicoSchema } from "@/lib/validators/precificacao.schema";
import { createServico, listServicos } from "@/server/services/precificacao.service";

export async function GET() {
  try {
    const session = await requireSession();
    return NextResponse.json(await listServicos(session.empresaId));
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireSession(["ADMIN"]);
    const body = await request.json().catch(() => null);
    const parsed = servicoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
    }
    const servico = await createServico(session.empresaId, parsed.data);
    return NextResponse.json(servico, { status: 201 });
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
