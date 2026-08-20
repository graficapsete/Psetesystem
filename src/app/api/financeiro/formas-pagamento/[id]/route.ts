import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { formaPagamentoSchema } from "@/lib/validators/financeiro.schema";
import { updateFormaPagamento, setFormaPagamentoAtiva } from "@/server/services/financeiro.service";
import { registrarEvento } from "@/server/services/auditoria.service";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession(["ADMIN", "FINANCEIRO"]);
    const body = await request.json().catch(() => null);

    const toggle = z.object({ ativo: z.boolean() }).safeParse(body);
    if (toggle.success && Object.keys(body).length === 1) {
      const forma = await setFormaPagamentoAtiva(session.empresaId, id, toggle.data.ativo);
      await registrarEvento({
        empresaId: session.empresaId,
        usuarioId: session.usuario.id,
        usuarioNome: session.usuario.nome,
        acao: toggle.data.ativo ? "ATIVAR" : "DESATIVAR",
        entidade: "FormaPagamento",
        entidadeId: forma.id,
        descricao: `${toggle.data.ativo ? "Reativou" : "Desativou"} a forma de pagamento "${forma.nome}"`,
      });
      return NextResponse.json(forma);
    }

    const parsed = formaPagamentoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
    }
    const forma = await updateFormaPagamento(session.empresaId, id, parsed.data);
    await registrarEvento({
      empresaId: session.empresaId,
      usuarioId: session.usuario.id,
      usuarioNome: session.usuario.nome,
      acao: "ATUALIZAR",
      entidade: "FormaPagamento",
      entidadeId: forma.id,
      descricao: `Atualizou a forma de pagamento "${forma.nome}"`,
    });
    return NextResponse.json(forma);
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
