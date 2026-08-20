import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { parseOfx } from "@/lib/ofx-parser";
import { sugerirConciliacao } from "@/server/services/conciliacao.service";

const TAMANHO_MAXIMO_BYTES = 5 * 1024 * 1024;

export async function POST(request: NextRequest) {
  try {
    const session = await requireSession(["ADMIN", "FINANCEIRO"]);
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Nenhum arquivo enviado" }, { status: 400 });
    }
    if (file.size > TAMANHO_MAXIMO_BYTES) {
      return NextResponse.json({ error: "Arquivo excede o tamanho máximo de 5MB" }, { status: 400 });
    }
    const conteudo = await file.text();
    const transacoes = parseOfx(conteudo);
    if (transacoes.length === 0) {
      return NextResponse.json({ error: "Nenhuma transação encontrada — verifique se o arquivo é um OFX válido" }, { status: 400 });
    }
    const sugestoes = await sugerirConciliacao(session.empresaId, transacoes);
    return NextResponse.json(sugestoes);
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
