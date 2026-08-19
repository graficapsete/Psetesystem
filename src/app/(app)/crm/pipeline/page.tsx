import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { getPipelineCRM } from "@/server/services/crm.service";
import { CrmPipelineClient } from "@/components/crm/crm-pipeline-client";

export default async function PipelineCRMPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (!["ADMIN", "VENDEDOR"].includes(session.papel)) redirect("/dashboard");

  const board = await getPipelineCRM(session.empresaId);
  if (!board) {
    return <p className="text-muted-foreground">Pipeline de CRM não encontrado para esta empresa.</p>;
  }

  return (
    <CrmPipelineClient
      initialData={{
        id: board.id,
        colunas: board.colunas.map((c) => ({ id: c.id, nome: c.nome, ordem: c.ordem, cor: c.cor, wipLimit: c.wipLimit })),
        oportunidades: board.oportunidades.map((o) => ({
          id: o.id,
          boardId: o.boardId,
          colunaId: o.colunaId,
          posicao: o.posicao,
          titulo: o.titulo,
          valorEstimadoCentavos: o.valorEstimadoCentavos,
          lead: { nome: o.lead.nome, telefone: o.lead.telefone },
          vendedor: o.vendedor ? { nome: o.vendedor.nome } : null,
        })),
      }}
    />
  );
}
