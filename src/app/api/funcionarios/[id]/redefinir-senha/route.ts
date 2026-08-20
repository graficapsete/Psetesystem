import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { resetarSenhaSchema } from "@/lib/validators/conta.schema";
import { resetarSenhaFuncionario } from "@/server/services/funcionarios.service";
import { registrarEvento } from "@/server/services/auditoria.service";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession(["ADMIN"]);
    const body = await request.json().catch(() => null);
    const parsed = resetarSenhaSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
    }
    await resetarSenhaFuncionario(session.empresaId, id, parsed.data.novaSenha);

    const funcionario = await prisma.funcionario.findFirst({ where: { id, empresaId: session.empresaId } });
    await registrarEvento({
      empresaId: session.empresaId,
      usuarioId: session.usuario.id,
      usuarioNome: session.usuario.nome,
      acao: "ATUALIZAR",
      entidade: "Usuario",
      entidadeId: id,
      descricao: `Redefiniu a senha de "${funcionario?.nome ?? id}"`,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
