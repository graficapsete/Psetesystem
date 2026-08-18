import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { produtoTemplateSchema } from "@/lib/validators/precificacao.schema";
import {
  getProdutoTemplate,
  updateProdutoTemplate,
  setProdutoTemplateAtivo,
} from "@/server/services/precificacao.service";
import { z } from "zod";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession();
    const template = await getProdutoTemplate(session.empresaId, id);
    if (!template) return NextResponse.json({ error: "Template não encontrado" }, { status: 404 });
    return NextResponse.json(template);
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession(["ADMIN"]);
    const body = await request.json().catch(() => null);

    const toggle = z.object({ ativo: z.boolean() }).safeParse(body);
    if (toggle.success && Object.keys(body).length === 1) {
      return NextResponse.json(await setProdutoTemplateAtivo(session.empresaId, id, toggle.data.ativo));
    }

    const parsed = produtoTemplateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
    }
    return NextResponse.json(await updateProdutoTemplate(session.empresaId, id, parsed.data));
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
