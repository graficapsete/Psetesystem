import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { transferirConversaSchema } from "@/lib/validators/whatsapp.schema";
import { transferirConversa } from "@/server/services/whatsapp.service";
import { getFuncionarioIdDoUsuario } from "@/server/services/pcp.service";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession(["ADMIN", "VENDEDOR"]);
    const body = await request.json().catch(() => null);
    const parsed = transferirConversaSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
    }

    const funcionarioId = await getFuncionarioIdDoUsuario(session.empresaId, session.usuario.id);
    const resultado = await transferirConversa(
      session.empresaId,
      id,
      parsed.data.funcionarioId,
      funcionarioId,
      session.papel === "ADMIN",
    );
    return NextResponse.json(resultado);
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
