import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { marcarContaPagarPaga, marcarContaReceberRecebida } from "@/server/services/financeiro.service";
import { registrarEvento } from "@/server/services/auditoria.service";
import { formatCentavos } from "@/lib/utils";

const schema = z.object({
  tipo: z.enum(["CONTA_PAGAR", "CONTA_RECEBER"]),
  id: z.string().min(1),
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
    const dataMovimento = new Date(parsed.data.data);

    if (parsed.data.tipo === "CONTA_PAGAR") {
      const conta = await marcarContaPagarPaga(session.empresaId, parsed.data.id, dataMovimento);
      await registrarEvento({
        empresaId: session.empresaId,
        usuarioId: session.usuario.id,
        usuarioNome: session.usuario.nome,
        acao: "PAGAR",
        entidade: "ContaPagar",
        entidadeId: conta.id,
        descricao: `Conciliou e marcou como paga a conta "${conta.descricao}" (${formatCentavos(conta.valorCentavos)}) via extrato bancário`,
      });
      return NextResponse.json(conta);
    }

    const conta = await marcarContaReceberRecebida(session.empresaId, parsed.data.id, dataMovimento);
    await registrarEvento({
      empresaId: session.empresaId,
      usuarioId: session.usuario.id,
      usuarioNome: session.usuario.nome,
      acao: "RECEBER",
      entidade: "ContaReceber",
      entidadeId: conta.id,
      descricao: `Conciliou e marcou como recebida a conta "${conta.descricao}" (${formatCentavos(conta.valorCentavos)}) via extrato bancário`,
    });
    return NextResponse.json(conta);
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
