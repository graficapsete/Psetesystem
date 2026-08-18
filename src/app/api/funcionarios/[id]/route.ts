import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { setFuncionarioAtivo } from "@/server/services/funcionarios.service";
import { z } from "zod";

const toggleSchema = z.object({ ativo: z.boolean() });

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession(["ADMIN"]);
    const body = await request.json().catch(() => null);
    const parsed = toggleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });
    }
    const funcionario = await setFuncionarioAtivo(session.empresaId, id, parsed.data.ativo);
    return NextResponse.json(funcionario);
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
