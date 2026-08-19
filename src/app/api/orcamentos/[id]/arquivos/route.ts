import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { uploadOrcamentoArquivo } from "@/server/services/orcamento-arquivos.service";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession(["ADMIN", "VENDEDOR"]);
    const formData = await request.formData();
    const file = formData.get("file");
    const tipo = formData.get("tipo");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Nenhum arquivo enviado" }, { status: 400 });
    }
    if (tipo !== "VISUALIZACAO" && tipo !== "PRODUCAO") {
      return NextResponse.json({ error: "Tipo de arquivo inválido" }, { status: 400 });
    }
    const arquivo = await uploadOrcamentoArquivo(session.empresaId, id, tipo, file, session.usuario.id);
    return NextResponse.json(arquivo, { status: 201 });
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
