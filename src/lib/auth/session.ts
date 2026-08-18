import "server-only";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE, EMPRESA_ATIVA_COOKIE, verifySessionToken } from "@/lib/auth/jwt";
import type { PapelUsuario } from "@/generated/prisma/enums";

export interface SessionContext {
  usuario: { id: string; nome: string; email: string };
  empresaId: string;
  empresaNome: string;
  papel: PapelUsuario;
  empresasDisponiveis: { id: string; nomeFantasia: string; papel: PapelUsuario }[];
}

/**
 * Contexto de sessão completo, resolvido a partir dos cookies + banco de dados.
 * Só pode ser chamado em Server Components, Route Handlers ou Server Actions (Node.js runtime) —
 * usa Prisma, então nunca deve ser importado pelo middleware (edge runtime).
 */
export async function getSessionContext(): Promise<SessionContext | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const verified = await verifySessionToken(token);
  if (!verified) return null;

  const usuario = await prisma.usuario.findUnique({
    where: { id: verified.usuarioId, ativo: true },
    include: {
      empresas: {
        include: { empresa: true },
      },
    },
  });
  if (!usuario) return null;

  const empresasDisponiveis = usuario.empresas
    .filter((ue) => ue.empresa.ativo)
    .map((ue) => ({
      id: ue.empresa.id,
      nomeFantasia: ue.empresa.nomeFantasia,
      papel: ue.papel,
    }));
  if (empresasDisponiveis.length === 0) return null;

  const empresaAtivaId = cookieStore.get(EMPRESA_ATIVA_COOKIE)?.value;
  const empresaAtiva =
    empresasDisponiveis.find((e) => e.id === empresaAtivaId) ?? empresasDisponiveis[0];

  return {
    usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email },
    empresaId: empresaAtiva.id,
    empresaNome: empresaAtiva.nomeFantasia,
    papel: empresaAtiva.papel,
    empresasDisponiveis,
  };
}
