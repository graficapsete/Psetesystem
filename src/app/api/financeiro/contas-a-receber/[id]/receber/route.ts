import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { marcarContaReceberRecebida } from "@/server/services/financeiro.service";
import { registrarEvento } from "@/server/services/auditoria.service";
import { formatCentavos } from "@/lib/utils";

export async function POST(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession(["ADMIN", "FINANCEIRO"]);
    const conta = await marcarContaReceberRecebida(session.empresaId, id);
    await registrarEvento({
      empresaId: session.empresaId,
      usuarioId: session.usuario.id,
      usuarioNome: session.usuario.nome,
      acao: "RECEBER",
      entidade: "ContaReceber",
      entidadeId: conta.id,
      descricao: `Marcou como recebida a conta "${conta.descricao}" (${formatCentavos(conta.valorCentavos)})`,
    });
    return NextResponse.json(conta);
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
