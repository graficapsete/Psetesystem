import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { getQuadroPCP } from "@/server/services/pcp.service";
import { OrdensListaClient } from "@/components/pcp/ordens-lista-client";

export default async function OrdensPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (!["ADMIN", "PRODUCAO"].includes(session.papel)) redirect("/dashboard");

  const board = await getQuadroPCP(session.empresaId);
  if (!board) {
    return <p className="text-muted-foreground">Quadro de PCP não encontrado para esta empresa.</p>;
  }

  return (
    <OrdensListaClient
      initialData={{
        id: board.id,
        colunas: board.colunas.map((c) => ({
          id: c.id,
          nome: c.nome,
          ordem: c.ordem,
          cor: c.cor,
          wipLimit: c.wipLimit,
        })),
        ordensProducao: board.ordensProducao.map((o) => ({
          id: o.id,
          numero: o.numero,
          boardId: o.boardId,
          colunaId: o.colunaId,
          posicao: o.posicao,
          prioridade: o.prioridade,
          prazoEntrega: o.prazoEntrega ? o.prazoEntrega.toISOString() : null,
          orcamento: {
            totalCentavos: o.orcamento.totalCentavos,
            cliente: { nome: o.orcamento.cliente.nome },
            formaPagamento: o.orcamento.formaPagamentoRef?.nome ?? o.orcamento.formaPagamento ?? null,
            itens: o.orcamento.itens.map((i) => ({
              produtoTemplate: i.produtoTemplate
                ? { nome: i.produtoTemplate.nome, categoria: i.produtoTemplate.categoria }
                : null,
            })),
          },
          responsaveis: o.responsaveis.map((r) => ({
            funcionario: { id: r.funcionario.id, nome: r.funcionario.nome },
          })),
          arquivos: o.arquivos.map((a) => ({ id: a.id })),
        })),
      }}
    />
  );
}
