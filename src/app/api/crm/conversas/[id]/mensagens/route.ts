import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { enviarMensagemSchema } from "@/lib/validators/whatsapp.schema";
import { autorDoUsuario, enviarMensagem, getConversa } from "@/server/services/whatsapp.service";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession(["ADMIN", "VENDEDOR"]);
    const body = await request.json().catch(() => null);
    const parsed = enviarMensagemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
    }
    // O autor é o que distingue envio de gente de envio de robô: define a assinatura e fica
    // registrado na mensagem, para depois se saber quem respondeu o quê.
    const autor = await autorDoUsuario(session.empresaId, session.usuario.id);
    await enviarMensagem(session.empresaId, id, parsed.data.texto, {
      interna: parsed.data.interna,
      autor: autor ?? undefined,
    });
    return NextResponse.json(await getConversa(session.empresaId, id), { status: 201 });
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
