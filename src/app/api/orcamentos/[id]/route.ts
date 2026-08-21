import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { orcamentoSchema } from "@/lib/validators/orcamento.schema";
import { getOrcamento, updateOrcamento } from "@/server/services/orcamentos.service";
import { registrarEvento } from "@/server/services/auditoria.service";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession();
    const orcamento = await getOrcamento(session.empresaId, id);
    if (!orcamento) return NextResponse.json({ error: "Orçamento não encontrado" }, { status: 404 });
    return NextResponse.json(orcamento);
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession(["ADMIN", "VENDEDOR"]);
    const body = await request.json().catch(() => null);
    const parsed = orcamentoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
    }
    const orcamento = await updateOrcamento(session.empresaId, id, parsed.data, session.papel);
    await registrarEvento({
      empresaId: session.empresaId,
      usuarioId: session.usuario.id,
      usuarioNome: session.usuario.nome,
      acao: "ATUALIZAR",
      entidade: "Orcamento",
      entidadeId: orcamento.id,
      descricao: `Editou o orçamento #${orcamento.numero}`,
    });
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
