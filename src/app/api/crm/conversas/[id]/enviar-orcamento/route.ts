import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { formatCentavos } from "@/lib/utils";
import { criarEventoOrcamento, gerarLinkPublico } from "@/server/services/orcamentos.service";
import { autorDoUsuario, enviarMensagem } from "@/server/services/whatsapp.service";

/**
 * Manda o link público do orçamento pela própria conversa.
 *
 * Diferente do botão "compartilhar no WhatsApp" da tela de orçamento, que é um deep link
 * wa.me: aquele abre o WhatsApp pessoal de quem clicou e não deixa registro nenhum no
 * sistema. Aqui a mensagem sai pela instância da empresa, entra na thread e fica registrada
 * também na linha do tempo do orçamento.
 */
const bodySchema = z.object({ orcamentoId: z.string().min(1) });

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession(["ADMIN", "VENDEDOR"]);

    const body = await request.json().catch(() => null);
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
    }

    const orcamento = await prisma.orcamento.findFirst({
      where: { id: parsed.data.orcamentoId, empresaId: session.empresaId },
      select: { id: true, numero: true, totalCentavos: true, cliente: { select: { nome: true } } },
    });
    if (!orcamento) return NextResponse.json({ error: "Orçamento não encontrado" }, { status: 404 });

    const token = await gerarLinkPublico(session.empresaId, orcamento.id);
    // A origem vem da própria requisição para o link funcionar tanto em localhost quanto no
    // domínio de produção, sem depender de uma variável de ambiente a mais.
    const url = new URL(`/orcamento/${token}`, request.nextUrl.origin).toString();

    const texto =
      `Segue o orçamento #${orcamento.numero} no valor de ${formatCentavos(orcamento.totalCentavos)}:\n${url}`;

    const autor = await autorDoUsuario(session.empresaId, session.usuario.id);
    await enviarMensagem(session.empresaId, id, texto, { autor: autor ?? undefined });

    await criarEventoOrcamento(
      session.empresaId,
      orcamento.id,
      { tipo: "WHATSAPP", descricao: `Link do orçamento enviado pelo WhatsApp para ${orcamento.cliente.nome}.` },
      autor?.nome ?? session.usuario.nome,
    ).catch(() => {
      // Registrar na linha do tempo é secundário — a mensagem já foi enviada ao cliente.
    });

    return NextResponse.json({ ok: true, url });
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
