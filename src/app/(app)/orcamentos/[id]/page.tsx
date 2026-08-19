import { notFound, redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { getOrcamento } from "@/server/services/orcamentos.service";
import { OrcamentoDetalheClient } from "@/components/orcamentos/orcamento-detalhe-client";

export default async function OrcamentoDetalhePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (!["ADMIN", "VENDEDOR"].includes(session.papel)) redirect("/dashboard");

  const orcamento = await getOrcamento(session.empresaId, id);
  if (!orcamento) notFound();

  return (
    <OrcamentoDetalheClient
      orcamento={{
        ...orcamento,
        criadoEm: orcamento.criadoEm.toISOString(),
        visualizacoes: orcamento.visualizacoes.map((v) => ({ visualizadoEm: v.visualizadoEm.toISOString() })),
      }}
    />
  );
}
