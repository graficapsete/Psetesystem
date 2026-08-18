import { SignJWT, jwtVerify } from "jose";

// Módulo intencionalmente sem dependência de Prisma/next-headers: é importado
// pelo middleware.ts, que roda em edge runtime e não pode carregar o driver
// nativo do SQLite (better-sqlite3).

export const SESSION_COOKIE = "session";
export const EMPRESA_ATIVA_COOKIE = "empresaAtivaId";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 dias

function getSecretKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error("SESSION_SECRET não configurado no .env");
  }
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(usuarioId: string): Promise<string> {
  return new SignJWT({ usuarioId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getSecretKey());
}

/** Verificação leve do JWT, sem tocar no banco — segura para rodar no middleware (edge). */
export async function verifySessionToken(
  token: string,
): Promise<{ usuarioId: string } | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (typeof payload.usuarioId !== "string") return null;
    return { usuarioId: payload.usuarioId };
  } catch {
    return null;
  }
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}

export function empresaAtivaCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}
