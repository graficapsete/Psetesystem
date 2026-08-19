import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { criarColuna } from "@/server/services/pcp.service";
import { kanbanColunaSchema } from "@/lib/validators/kanban-coluna.schema";

export async function POST(request: NextRequest) {
  try {
    const session = await requireSession(["ADMIN", "PRODUCAO"]);
    const body = await request.json();
    const parsed = kanbanColunaSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
    }
    const coluna = await criarColuna(session.empresaId, parsed.data);
    return NextResponse.json(coluna, { status: 201 });
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
