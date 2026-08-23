import { NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { prisma } from "@/lib/prisma";
import { resolverNomeGrupo } from "@/server/services/whatsapp.service";

/**
 * Busca na Evolution API o nome dos grupos que ainda estão sem nome.
 *
 * Existe porque os grupos criados antes desta correção nunca tiveram o nome guardado (o
 * pushName de uma mensagem de grupo é o nome de quem falou, não do grupo). Sem isto, um
 * grupo só ganharia nome quando alguém escrevesse nele de novo. É idempotente — rodar duas
 * vezes não faz mal, só pula quem já tem nome.
 */
export async function POST() {
  try {
    const session = await requireSession(["ADMIN"]);

    const grupos = await prisma.conversa.findMany({
      where: { empresaId: session.empresaId, tipo: "GRUPO", nomeContato: null, identificadorExterno: { not: null } },
      select: { id: true, identificadorExterno: true },
    });

    let resolvidos = 0;
    for (const grupo of grupos) {
      const nome = await resolverNomeGrupo(session.empresaId, grupo.id, grupo.identificadorExterno!);
      if (nome) resolvidos++;
    }

    return NextResponse.json({ total: grupos.length, resolvidos });
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
