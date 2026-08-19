import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { atividadeSchema } from "@/lib/validators/crm.schema";
import { addAtividade } from "@/server/services/crm.service";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession(["ADMIN", "VENDEDOR"]);
    const body = await request.json().catch(() => null);
    const parsed = atividadeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
    }
    const atividade = await addAtividade(session.empresaId, id, parsed.data);
    return NextResponse.json(atividade, { status: 201 });
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
