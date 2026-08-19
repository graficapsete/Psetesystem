import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { fornecedorSchema } from "@/lib/validators/financeiro.schema";
import { updateFornecedor, setFornecedorAtivo } from "@/server/services/financeiro.service";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession(["ADMIN", "FINANCEIRO"]);
    const body = await request.json().catch(() => null);

    const toggle = z.object({ ativo: z.boolean() }).safeParse(body);
    if (toggle.success && Object.keys(body).length === 1) {
      return NextResponse.json(await setFornecedorAtivo(session.empresaId, id, toggle.data.ativo));
    }

    const parsed = fornecedorSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
    }
    return NextResponse.json(await updateFornecedor(session.empresaId, id, parsed.data));
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
