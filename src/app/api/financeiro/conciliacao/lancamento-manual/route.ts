import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { createLancamentoCaixaManual } from "@/server/services/financeiro.service";
import { registrarEvento } from "@/server/services/auditoria.service";
import { formatCentavos } from "@/lib/utils";

const schema = z.object({
  tipo: z.enum(["ENTRADA", "SAIDA"]),
  descricao: z.string().min(1, "Descrição obrigatória"),
  valorCentavos: z.coerce.number().int().positive(),
  data: z.string().min(1),
});

export async function POST(request: NextRequest) {
  try {
    const session = await requireSession(["ADMIN", "FINANCEIRO"]);
    const body = await request.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
    }
    const lancamento = await createLancamentoCaixaManual(session.empresaId, {
      tipo: parsed.data.tipo,
      descricao: parsed.data.descricao,
      valorCentavos: parsed.data.valorCentavos,
      data: new Date(parsed.data.data),
    });
    await registrarEvento({
      empresaId: session.empresaId,
      usuarioId: session.usuario.id,
      usuarioNome: session.usuario.nome,
      acao: "CRIAR",
      entidade: "LancamentoCaixa",
      entidadeId: lancamento.id,
      descricao: `Registrou lançamento manual "${lancamento.descricao}" (${formatCentavos(lancamento.valorCentavos)}) via conciliação bancária`,
    });
    return NextResponse.json(lancamento, { status: 201 });
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
