import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { atualizarColuna, excluirColuna } from "@/server/services/pcp.service";
import { registrarEvento } from "@/server/services/auditoria.service";
import { kanbanColunaSchema } from "@/lib/validators/kanban-coluna.schema";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession(["ADMIN", "PRODUCAO"]);
    const body = await request.json();
    const parsed = kanbanColunaSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
    }
    const coluna = await atualizarColuna(session.empresaId, id, parsed.data);
    return NextResponse.json(coluna);
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession(["ADMIN", "PRODUCAO"]);
    const coluna = await excluirColuna(session.empresaId, id);
    await registrarEvento({
      empresaId: session.empresaId,
      usuarioId: session.usuario.id,
      usuarioNome: session.usuario.nome,
      acao: "EXCLUIR",
      entidade: "KanbanColuna",
      entidadeId: id,
      descricao: `Excluiu a coluna "${coluna.nome}" do quadro PCP`,
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
