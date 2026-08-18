import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  SESSION_COOKIE,
  EMPRESA_ATIVA_COOKIE,
  verifySessionToken,
  empresaAtivaCookieOptions,
} from "@/lib/auth/jwt";
import { empresaAtivaSchema } from "@/lib/validators/auth.schema";

export async function POST(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const verified = token ? await verifySessionToken(token) : null;
  if (!verified) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = empresaAtivaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });
  }

  const vinculo = await prisma.usuarioEmpresa.findUnique({
    where: { usuarioId_empresaId: { usuarioId: verified.usuarioId, empresaId: parsed.data.empresaId } },
    include: { empresa: true },
  });

  if (!vinculo || !vinculo.empresa.ativo) {
    return NextResponse.json({ error: "Você não tem acesso a esta empresa" }, { status: 403 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(EMPRESA_ATIVA_COOKIE, vinculo.empresaId, empresaAtivaCookieOptions());
  return response;
}
