import "server-only";
import { NextResponse } from "next/server";
import { getSessionContext, type SessionContext } from "@/lib/auth/session";
import type { PapelUsuario } from "@/generated/prisma/enums";

export class AuthError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

/** Usa em Route Handlers: lança AuthError (401/403) se não autenticado ou sem o papel exigido. */
export async function requireSession(papeisPermitidos?: PapelUsuario[]): Promise<SessionContext> {
  const session = await getSessionContext();
  if (!session) {
    throw new AuthError("Não autenticado", 401);
  }
  if (papeisPermitidos && !papeisPermitidos.includes(session.papel)) {
    throw new AuthError("Sem permissão para esta ação", 403);
  }
  return session;
}

export function authErrorResponse(error: unknown): NextResponse | null {
  if (error instanceof AuthError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  return null;
}
