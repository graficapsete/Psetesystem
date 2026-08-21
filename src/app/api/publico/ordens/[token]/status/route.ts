import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getOrdemProducaoPorTokenPublico, atualizarStatusPorTokenPublico } from "@/server/services/pcp.service";
import { registrarEvento } from "@/server/services/auditoria.service";

const schema = z.object({ funcionarioId: z.string().min(1), colunaId: z.string().min(1) });

export async function POST(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await params;
    const body = await request.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
    }

    const ordemAntes = await getOrdemProducaoPorTokenPublico(token);
    if (!ordemAntes) return NextResponse.json({ error: "Ordem de produção não encontrada" }, { status: 404 });

    const funcionario = await prisma.funcionario.findFirst({
      where: { id: parsed.data.funcionarioId, empresaId: ordemAntes.empresaId, ativo: true },
    });
    if (!funcionario) return NextResponse.json({ error: "Funcionário inválido" }, { status: 400 });

    const colunaDestino = ordemAntes.board.colunas.find((c) => c.id === parsed.data.colunaId);
    if (!colunaDestino) return NextResponse.json({ error: "Etapa inválida" }, { status: 400 });

    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    const proto = request.headers.get("x-forwarded-proto") ?? "https";
    const origin = host ? `${proto}://${host}` : undefined;
    const ordem = await atualizarStatusPorTokenPublico(token, parsed.data.colunaId, origin);

    await registrarEvento({
      empresaId: ordemAntes.empresaId,
      usuarioId: funcionario.usuarioId,
      usuarioNome: funcionario.nome,
      acao: "STATUS",
      entidade: "OrdemProducao",
      entidadeId: ordem.id,
      descricao: `Atualizou a OS #${ordemAntes.numero} para "${colunaDestino.nome}" via QR code (chão de fábrica)`,
    });

    return NextResponse.json({ ok: true, colunaNome: colunaDestino.nome });
  } catch (error) {
    if (error instanceof Error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
