import { notFound, redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import {
  getProdutoTemplate,
  listInsumos,
  listServicos,
  getConfiguracaoPrecificacao,
} from "@/server/services/precificacao.service";
import { TemplateDetalheClient } from "@/components/precificacao/template-detalhe-client";

export default async function TemplateDetalhePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (session.papel !== "ADMIN") redirect("/dashboard");

  const [template, insumos, servicos, config] = await Promise.all([
    getProdutoTemplate(session.empresaId, id),
    listInsumos(session.empresaId),
    listServicos(session.empresaId),
    getConfiguracaoPrecificacao(session.empresaId),
  ]);

  if (!template) notFound();

  return (
    <TemplateDetalheClient
      template={{
        ...template,
        precoMercadoAtualizadoEm: template.precoMercadoAtualizadoEm?.toISOString() ?? null,
      }}
      insumosDisponiveis={insumos.filter((i) => i.ativo).map(({ historicoCustos, ...rest }) => rest)}
      servicosDisponiveis={servicos.filter((s) => s.ativo)}
      config={config}
    />
  );
}
