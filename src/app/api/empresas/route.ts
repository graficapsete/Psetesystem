import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { empresaSchema } from "@/lib/validators/empresa.schema";
import { createEmpresa, listEmpresasDoUsuario } from "@/server/services/empresas.service";

export async function GET() {
  try {
    const session = await requireSession();
    const empresas = await listEmpresasDoUsuario(session.usuario.id);
    return NextResponse.json(empresas);
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireSession();
    const body = await request.json().catch(() => null);
    const parsed = empresaSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
    }
    const empresa = await createEmpresa(parsed.data, session.usuario.id);
    return NextResponse.json(empresa, { status: 201 });
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error && error.message.includes("Unique")) {
      return NextResponse.json({ error: "Já existe uma empresa com este CNPJ" }, { status: 409 });
    }
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
