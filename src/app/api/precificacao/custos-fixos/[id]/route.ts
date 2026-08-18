import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { custoFixoSchema } from "@/lib/validators/precificacao.schema";
import { updateCustoFixo, setCustoFixoAtivo } from "@/server/services/precificacao.service";
import { z } from "zod";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession(["ADMIN"]);
    const body = await request.json().catch(() => null);

    const toggle = z.object({ ativo: z.boolean() }).safeParse(body);
    if (toggle.success && Object.keys(body).length === 1) {
      return NextResponse.json(await setCustoFixoAtivo(session.empresaId, id, toggle.data.ativo));
    }

    const parsed = custoFixoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
    }
    return NextResponse.json(await updateCustoFixo(session.empresaId, id, parsed.data));
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
