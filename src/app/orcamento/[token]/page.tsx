import { notFound } from "next/navigation";
import {
  getOrcamentoPorTokenPublico,
  registrarVisualizacaoOrcamento,
} from "@/server/services/orcamentos.service";
import { OrcamentoPublicoClient } from "@/components/orcamentos/orcamento-publico-client";

export default async function OrcamentoPublicoPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const orcamento = await getOrcamentoPorTokenPublico(token);
  if (!orcamento) notFound();

  await registrarVisualizacaoOrcamento(orcamento.id);

  return (
    <OrcamentoPublicoClient
      token={token}
      orcamento={{
        numero: orcamento.numero,
        versao: orcamento.versao,
        status: orcamento.status,
        validadeDias: orcamento.validadeDias,
        observacoes: orcamento.observacoes,
        subtotalCentavos: orcamento.subtotalCentavos,
        descontoCentavos: orcamento.descontoCentavos,
        totalCentavos: orcamento.totalCentavos,
        criadoEm: orcamento.criadoEm.toISOString(),
        empresa: orcamento.empresa,
        cliente: orcamento.cliente,
        vendedor: orcamento.vendedor,
        itens: orcamento.itens.map((i) => ({
          descricao: i.descricao,
          quantidade: i.quantidade,
          areaM2: i.areaM2,
          precoUnitarioCentavos: i.precoUnitarioCentavos,
          precoTotalCentavos: i.precoTotalCentavos,
        })),
      }}
    />
  );
}
