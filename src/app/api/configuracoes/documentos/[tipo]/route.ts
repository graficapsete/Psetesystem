import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { TIPOS_DOCUMENTO_PDF, configuracaoDocumentoSchema } from "@/lib/validators/documento-pdf.schema";
import { getConfiguracaoDocumento, salvarConfiguracaoDocumento } from "@/server/services/documentos-pdf.service";
import { registrarEvento } from "@/server/services/auditoria.service";
import type { TipoDocumentoPdf } from "@/lib/pdf/blocos";

function validarTipo(tipo: string): tipo is TipoDocumentoPdf {
  return (TIPOS_DOCUMENTO_PDF as readonly string[]).includes(tipo);
}

export async function GET(_request: NextRequest, { params }: { params: Promise<{ tipo: string }> }) {
  try {
    const { tipo } = await params;
    const session = await requireSession(["ADMIN"]);
    if (!validarTipo(tipo)) return NextResponse.json({ error: "Tipo de documento inválido" }, { status: 400 });
    return NextResponse.json(await getConfiguracaoDocumento(session.empresaId, tipo));
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ tipo: string }> }) {
  try {
    const { tipo } = await params;
    const session = await requireSession(["ADMIN"]);
    if (!validarTipo(tipo)) return NextResponse.json({ error: "Tipo de documento inválido" }, { status: 400 });

    const body = await request.json().catch(() => null);
    const parsed = configuracaoDocumentoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
    }

    await salvarConfiguracaoDocumento(session.empresaId, tipo, parsed.data);
    await registrarEvento({
      empresaId: session.empresaId,
      usuarioId: session.usuario.id,
      usuarioNome: session.usuario.nome,
      acao: "ATUALIZAR",
      entidade: "ConfiguracaoDocumentoPdf",
      descricao: `Atualizou o layout de PDF de ${tipo === "ORCAMENTO" ? "orçamento" : "ordem de produção"} (modelo "${parsed.data.template}")`,
    });
    return NextResponse.json(await getConfiguracaoDocumento(session.empresaId, tipo));
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
