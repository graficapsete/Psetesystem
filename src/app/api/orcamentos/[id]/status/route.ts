import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { atualizarStatusOrcamento } from "@/server/services/orcamentos.service";

const bodySchema = z.object({ status: z.enum(["ENVIADO", "APROVADO", "REJEITADO"]) });

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession(["ADMIN", "VENDEDOR"]);
    const body = await request.json().catch(() => null);
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Status inválido" }, { status: 400 });
    }
    const orcamento = await atualizarStatusOrcamento(session.empresaId, id, parsed.data.status);
    return NextResponse.json(orcamento);
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
