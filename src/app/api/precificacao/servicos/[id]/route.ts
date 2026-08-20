import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { servicoSchema } from "@/lib/validators/precificacao.schema";
import { updateServico, setServicoAtivo } from "@/server/services/precificacao.service";
import { registrarEvento } from "@/server/services/auditoria.service";
import { z } from "zod";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession(["ADMIN"]);
    const body = await request.json().catch(() => null);

    const toggle = z.object({ ativo: z.boolean() }).safeParse(body);
    if (toggle.success && Object.keys(body).length === 1) {
      const servico = await setServicoAtivo(session.empresaId, id, toggle.data.ativo);
      await registrarEvento({
        empresaId: session.empresaId,
        usuarioId: session.usuario.id,
        usuarioNome: session.usuario.nome,
        acao: toggle.data.ativo ? "ATIVAR" : "DESATIVAR",
        entidade: "ServicoProducao",
        entidadeId: servico.id,
        descricao: `${toggle.data.ativo ? "Reativou" : "Desativou"} o serviço "${servico.nome}"`,
      });
      return NextResponse.json(servico);
    }

    const parsed = servicoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
    }
    const servico = await updateServico(session.empresaId, id, parsed.data);
    await registrarEvento({
      empresaId: session.empresaId,
      usuarioId: session.usuario.id,
      usuarioNome: session.usuario.nome,
      acao: "ATUALIZAR",
      entidade: "ServicoProducao",
      entidadeId: servico.id,
      descricao: `Atualizou o serviço "${servico.nome}"`,
    });
    return NextResponse.json(servico);
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
