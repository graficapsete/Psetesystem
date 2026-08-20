import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { notaFiscalSchema } from "@/lib/validators/nota-fiscal.schema";
import { criarNotaFiscal, listNotasFiscais } from "@/server/services/notas-fiscais.service";
import { registrarEvento } from "@/server/services/auditoria.service";

export async function GET(request: NextRequest) {
  try {
    const session = await requireSession(["ADMIN", "FINANCEIRO", "VENDEDOR"]);
    const orcamentoId = request.nextUrl.searchParams.get("orcamentoId") ?? undefined;
    return NextResponse.json(await listNotasFiscais(session.empresaId, { orcamentoId }));
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireSession(["ADMIN", "FINANCEIRO", "VENDEDOR"]);
    const formData = await request.formData();
    const raw = Object.fromEntries(formData.entries());
    const parsed = notaFiscalSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
    }
    const file = formData.get("file");
    const nota = await criarNotaFiscal(
      session.empresaId,
      parsed.data,
      session.usuario.id,
      file instanceof File ? file : null,
    );
    await registrarEvento({
      empresaId: session.empresaId,
      usuarioId: session.usuario.id,
      usuarioNome: session.usuario.nome,
      acao: "CRIAR",
      entidade: "NotaFiscal",
      entidadeId: nota.id,
      descricao: `Registrou a nota fiscal ${parsed.data.tipo} nº ${parsed.data.numero}`,
    });
    return NextResponse.json(nota, { status: 201 });
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
