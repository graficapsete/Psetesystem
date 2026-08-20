import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { formaPagamentoSchema } from "@/lib/validators/financeiro.schema";
import { createFormaPagamento, listFormasPagamento } from "@/server/services/financeiro.service";
import { registrarEvento } from "@/server/services/auditoria.service";

export async function GET() {
  try {
    const session = await requireSession(["ADMIN", "FINANCEIRO", "VENDEDOR"]);
    return NextResponse.json(await listFormasPagamento(session.empresaId));
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireSession(["ADMIN", "FINANCEIRO"]);
    const body = await request.json().catch(() => null);
    const parsed = formaPagamentoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
    }
    const forma = await createFormaPagamento(session.empresaId, parsed.data);
    await registrarEvento({
      empresaId: session.empresaId,
      usuarioId: session.usuario.id,
      usuarioNome: session.usuario.nome,
      acao: "CRIAR",
      entidade: "FormaPagamento",
      entidadeId: forma.id,
      descricao: `Cadastrou a forma de pagamento "${forma.nome}"`,
    });
    return NextResponse.json(forma, { status: 201 });
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
