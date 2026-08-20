import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { maquinaSchema } from "@/lib/validators/precificacao.schema";
import { updateMaquina, setMaquinaAtiva } from "@/server/services/precificacao.service";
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
      const maquina = await setMaquinaAtiva(session.empresaId, id, toggle.data.ativo);
      await registrarEvento({
        empresaId: session.empresaId,
        usuarioId: session.usuario.id,
        usuarioNome: session.usuario.nome,
        acao: toggle.data.ativo ? "ATIVAR" : "DESATIVAR",
        entidade: "Maquina",
        entidadeId: maquina.id,
        descricao: `${toggle.data.ativo ? "Reativou" : "Desativou"} a máquina "${maquina.nome}"`,
      });
      return NextResponse.json(maquina);
    }

    const parsed = maquinaSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
    }
    const maquina = await updateMaquina(session.empresaId, id, parsed.data);
    await registrarEvento({
      empresaId: session.empresaId,
      usuarioId: session.usuario.id,
      usuarioNome: session.usuario.nome,
      acao: "ATUALIZAR",
      entidade: "Maquina",
      entidadeId: maquina.id,
      descricao: `Atualizou a máquina "${maquina.nome}" — custo-hora agora ${formatCentavos(maquina.custoHoraCalculadoCentavos)}`,
    });
    return NextResponse.json(maquina);
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
