import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { criarNovaVersaoOrcamento } from "@/server/services/orcamentos.service";
import { registrarEvento } from "@/server/services/auditoria.service";

export async function POST(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession(["ADMIN", "VENDEDOR"]);
    const novo = await criarNovaVersaoOrcamento(session.empresaId, id);
    await registrarEvento({
      empresaId: session.empresaId,
      usuarioId: session.usuario.id,
      usuarioNome: session.usuario.nome,
      acao: "CRIAR",
      entidade: "Orcamento",
      entidadeId: novo.id,
      descricao: `Criou a versão v${novo.versao} do orçamento #${novo.numero}`,
    });
    return NextResponse.json({ id: novo.id, numero: novo.numero, versao: novo.versao }, { status: 201 });
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
