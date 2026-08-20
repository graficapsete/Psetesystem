import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { entregaSchema } from "@/lib/validators/entrega.schema";
import { criarEntrega, listEntregas } from "@/server/services/entregas.service";
import { registrarEvento } from "@/server/services/auditoria.service";

export async function GET() {
  try {
    const session = await requireSession(["ADMIN", "PRODUCAO"]);
    return NextResponse.json(await listEntregas(session.empresaId));
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireSession(["ADMIN", "PRODUCAO"]);
    const body = await request.json().catch(() => null);
    const parsed = entregaSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
    }
    const entrega = await criarEntrega(session.empresaId, parsed.data);
    await registrarEvento({
      empresaId: session.empresaId,
      usuarioId: session.usuario.id,
      usuarioNome: session.usuario.nome,
      acao: "CRIAR",
      entidade: "Entrega",
      entidadeId: entrega.id,
      descricao: `Iniciou o controle de entrega da OP #${entrega.ordemProducao.numero}`,
    });
    return NextResponse.json(entrega, { status: 201 });
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
