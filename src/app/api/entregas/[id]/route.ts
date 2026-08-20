import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { statusEntregaSchema } from "@/lib/validators/entrega.schema";
import { atualizarStatusEntrega, deletarEntrega } from "@/server/services/entregas.service";
import { registrarEvento } from "@/server/services/auditoria.service";

const STATUS_LABEL: Record<string, string> = {
  AGUARDANDO: "Aguardando",
  SAIU_PARA_ENTREGA: "Saiu para entrega",
  ENTREGUE: "Entregue",
};

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession(["ADMIN", "PRODUCAO"]);
    const body = await request.json().catch(() => null);
    const parsed = statusEntregaSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
    }
    const entrega = await atualizarStatusEntrega(session.empresaId, id, parsed.data.status);
    await registrarEvento({
      empresaId: session.empresaId,
      usuarioId: session.usuario.id,
      usuarioNome: session.usuario.nome,
      acao: "STATUS",
      entidade: "Entrega",
      entidadeId: entrega.id,
      descricao: `Atualizou a entrega da OP #${entrega.ordemProducao.numero} para "${STATUS_LABEL[parsed.data.status]}"`,
    });
    return NextResponse.json(entrega);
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
    const entrega = await deletarEntrega(session.empresaId, id);
    await registrarEvento({
      empresaId: session.empresaId,
      usuarioId: session.usuario.id,
      usuarioNome: session.usuario.nome,
      acao: "EXCLUIR",
      entidade: "Entrega",
      entidadeId: id,
      descricao: `Removeu o controle de entrega da OP`,
    });
    return NextResponse.json({ ok: true, ordemProducaoId: entrega.ordemProducaoId });
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
