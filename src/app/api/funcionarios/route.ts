import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { funcionarioSchema } from "@/lib/validators/funcionario.schema";
import { createFuncionario, listFuncionarios } from "@/server/services/funcionarios.service";

export async function GET() {
  try {
    const session = await requireSession(["ADMIN"]);
    const funcionarios = await listFuncionarios(session.empresaId);
    return NextResponse.json(funcionarios);
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireSession(["ADMIN"]);
    const body = await request.json().catch(() => null);
    const parsed = funcionarioSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
    }
    const funcionario = await createFuncionario(session.empresaId, parsed.data);
    return NextResponse.json(funcionario, { status: 201 });
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error && error.message.includes("Já existe")) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
