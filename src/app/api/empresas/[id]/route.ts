import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { empresaSchema } from "@/lib/validators/empresa.schema";
import { updateEmpresa, setEmpresaAtiva } from "@/server/services/empresas.service";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession(["ADMIN"]);
    if (session.empresaId !== id) {
      return NextResponse.json({ error: "Só é possível editar a empresa ativa" }, { status: 403 });
    }
    const body = await request.json().catch(() => null);
    const parsed = empresaSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
    }
    const empresa = await updateEmpresa(id, parsed.data);
    return NextResponse.json(empresa);
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession(["ADMIN"]);
    if (session.empresaId !== id) {
      return NextResponse.json({ error: "Só é possível desativar a empresa ativa" }, { status: 403 });
    }
    await setEmpresaAtiva(id, false);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
