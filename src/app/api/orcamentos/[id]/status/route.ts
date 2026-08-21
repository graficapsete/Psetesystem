import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { atualizarStatusOrcamento } from "@/server/services/orcamentos.service";
import { registrarEvento } from "@/server/services/auditoria.service";

const bodySchema = z.object({ status: z.enum(["ENVIADO", "APROVADO", "REJEITADO"]) });

const ACAO_POR_STATUS: Record<string, string> = { ENVIADO: "ENVIAR", APROVADO: "APROVAR", REJEITADO: "REJEITAR" };

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession(["ADMIN", "VENDEDOR"]);
    const body = await request.json().catch(() => null);
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Status inválido" }, { status: 400 });
    }
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    const proto = request.headers.get("x-forwarded-proto") ?? "https";
    const origin = host ? `${proto}://${host}` : undefined;
    const orcamento = await atualizarStatusOrcamento(session.empresaId, id, parsed.data.status, session.papel, origin);
    await registrarEvento({
      empresaId: session.empresaId,
      usuarioId: session.usuario.id,
      usuarioNome: session.usuario.nome,
      acao: ACAO_POR_STATUS[parsed.data.status] ?? "STATUS",
      entidade: "Orcamento",
      entidadeId: orcamento.id,
      descricao: `${ACAO_POR_STATUS[parsed.data.status] === "APROVAR" ? "Aprovou" : ACAO_POR_STATUS[parsed.data.status] === "REJEITAR" ? "Rejeitou" : "Enviou"} o orçamento #${orcamento.numero}`,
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
