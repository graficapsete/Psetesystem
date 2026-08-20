import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { getConfiguracaoDocumento } from "@/server/services/documentos-pdf.service";
import { DocumentosPdfClient } from "@/components/configuracoes/documentos-pdf-client";

export default async function ConfiguracaoDocumentosPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (session.papel !== "ADMIN") redirect("/dashboard");

  const [orcamento, ordemProducao] = await Promise.all([
    getConfiguracaoDocumento(session.empresaId, "ORCAMENTO"),
    getConfiguracaoDocumento(session.empresaId, "ORDEM_PRODUCAO"),
  ]);

  return <DocumentosPdfClient initial={{ ORCAMENTO: orcamento, ORDEM_PRODUCAO: ordemProducao }} />;
}
