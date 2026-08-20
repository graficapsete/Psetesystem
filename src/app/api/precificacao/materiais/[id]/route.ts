import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { insumoSchema } from "@/lib/validators/precificacao.schema";
import { updateInsumo, setInsumoAtivo } from "@/server/services/precificacao.service";
import { registrarEvento } from "@/server/services/auditoria.service";
import { formatCentavos } from "@/lib/utils";
import { z } from "zod";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession(["ADMIN"]);
    const body = await request.json().catch(() => null);

    const toggle = z.object({ ativo: z.boolean() }).safeParse(body);
    if (toggle.success && Object.keys(body).length === 1) {
      const insumo = await setInsumoAtivo(session.empresaId, id, toggle.data.ativo);
      await registrarEvento({
        empresaId: session.empresaId,
        usuarioId: session.usuario.id,
        usuarioNome: session.usuario.nome,
        acao: toggle.data.ativo ? "ATIVAR" : "DESATIVAR",
        entidade: "Insumo",
        entidadeId: insumo.id,
        descricao: `${toggle.data.ativo ? "Reativou" : "Desativou"} o material "${insumo.nome}"`,
      });
      return NextResponse.json(insumo);
    }

    const parsed = insumoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
    }
    const insumo = await updateInsumo(session.empresaId, id, parsed.data);
    await registrarEvento({
      empresaId: session.empresaId,
      usuarioId: session.usuario.id,
      usuarioNome: session.usuario.nome,
      acao: "ATUALIZAR",
      entidade: "Insumo",
      entidadeId: insumo.id,
      descricao: `Atualizou o material "${insumo.nome}" — custo unitário agora ${formatCentavos(insumo.custoUnitarioCentavos)}`,
    });
    return NextResponse.json(insumo);
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
