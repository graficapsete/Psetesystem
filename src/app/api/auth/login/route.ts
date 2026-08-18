import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/auth/password";
import { createSessionToken, sessionCookieOptions, empresaAtivaCookieOptions } from "@/lib/auth/jwt";
import { SESSION_COOKIE, EMPRESA_ATIVA_COOKIE } from "@/lib/auth/jwt";
import { loginSchema } from "@/lib/validators/auth.schema";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });
  }
  const { email, senha } = parsed.data;

  const usuario = await prisma.usuario.findUnique({
    where: { email },
    include: {
      empresas: {
        where: { empresa: { ativo: true } },
        include: { empresa: true },
      },
    },
  });

  if (!usuario || !usuario.ativo) {
    return NextResponse.json({ error: "E-mail ou senha inválidos" }, { status: 401 });
  }

  const senhaValida = await verifyPassword(senha, usuario.senhaHash);
  if (!senhaValida) {
    return NextResponse.json({ error: "E-mail ou senha inválidos" }, { status: 401 });
  }

  if (usuario.empresas.length === 0) {
    return NextResponse.json(
      { error: "Usuário não está vinculado a nenhuma empresa ativa" },
      { status: 403 },
    );
  }

  const token = await createSessionToken(usuario.id);
  const response = NextResponse.json({
    ok: true,
    precisaSelecionarEmpresa: usuario.empresas.length > 1,
    empresas: usuario.empresas.map((ue) => ({ id: ue.empresa.id, nome: ue.empresa.nomeFantasia })),
  });
  response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());

  if (usuario.empresas.length === 1) {
    response.cookies.set(EMPRESA_ATIVA_COOKIE, usuario.empresas[0].empresa.id, empresaAtivaCookieOptions());
  }

  return response;
}
