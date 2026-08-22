import { NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { prisma } from "@/lib/prisma";
import { listOrcamentosPorCliente } from "@/server/services/orcamentos.service";
import { listOportunidadesPorCliente, listOportunidadesPorLead } from "@/server/services/crm.service";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession(["ADMIN", "VENDEDOR"]);

    const conversa = await prisma.conversa.findFirst({
      where: { id, empresaId: session.empresaId },
      select: { clienteId: true, leadId: true },
    });
    if (!conversa) return NextResponse.json({ error: "Conversa não encontrada" }, { status: 404 });

    const totalMidias = await prisma.mensagem.count({
      where: { conversaId: id, midiaTipo: { not: null } },
    });

    let orcamentos: Awaited<ReturnType<typeof listOrcamentosPorCliente>> = [];
    let oportunidades: Awaited<ReturnType<typeof listOportunidadesPorCliente>> = [];

    if (conversa.clienteId) {
      [orcamentos, oportunidades] = await Promise.all([
        listOrcamentosPorCliente(session.empresaId, conversa.clienteId),
        listOportunidadesPorCliente(session.empresaId, conversa.clienteId),
      ]);
    } else if (conversa.leadId) {
      oportunidades = await listOportunidadesPorLead(session.empresaId, conversa.leadId);
    }

    return NextResponse.json({
      orcamentos,
      oportunidades,
      totalMidias,
      temCliente: !!conversa.clienteId,
    });
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
