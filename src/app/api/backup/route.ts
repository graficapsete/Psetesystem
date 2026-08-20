import { NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { exportarDadosEmpresa } from "@/server/services/backup.service";
import { registrarEvento } from "@/server/services/auditoria.service";

export async function GET() {
  try {
    const session = await requireSession(["ADMIN"]);
    const dados = await exportarDadosEmpresa(session.empresaId);

    await registrarEvento({
      empresaId: session.empresaId,
      usuarioId: session.usuario.id,
      usuarioNome: session.usuario.nome,
      acao: "EXPORTAR",
      entidade: "Empresa",
      descricao: "Exportou um backup completo dos dados da empresa",
    });

    const dataArquivo = new Date().toISOString().slice(0, 10);
    return new NextResponse(JSON.stringify(dados, null, 2), {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="backup-sistema-psete-${dataArquivo}.json"`,
      },
    });
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
