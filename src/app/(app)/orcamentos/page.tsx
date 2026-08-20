import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { listOrcamentos } from "@/server/services/orcamentos.service";
import { OrcamentosClient } from "@/components/orcamentos/orcamentos-client";

export default async function OrcamentosPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (!["ADMIN", "VENDEDOR"].includes(session.papel)) redirect("/dashboard");

  const orcamentos = await listOrcamentos(session.empresaId);

  return (
    <OrcamentosClient
      initialData={orcamentos.map((o) => ({
        id: o.id,
        numero: o.numero,
        versao: o.versao,
        status: o.status,
        classificacao: o.classificacao,
        validadeDias: o.validadeDias,
        totalCentavos: o.totalCentavos,
        criadoEm: o.criadoEm.toISOString(),
        cliente: { nome: o.cliente.nome, telefone: o.cliente.telefone, celular: o.cliente.celular },
        vendedor: { id: o.vendedor.id, nome: o.vendedor.nome },
        itens: o.itens.map((i) => ({
          descricao: i.descricao,
          produtoTemplate: i.produtoTemplate ? { nome: i.produtoTemplate.nome } : null,
        })),
        _count: { visualizacoes: o._count.visualizacoes, eventos: o._count.eventos },
        visualizacoes: o.visualizacoes.map((v) => ({ visualizadoEm: v.visualizadoEm.toISOString() })),
        eventos: o.eventos.map((e) => ({
          tipo: e.tipo,
          descricao: e.descricao,
          criadoPorNome: e.criadoPorNome,
          criadoEm: e.criadoEm.toISOString(),
        })),
      }))}
    />
  );
}
