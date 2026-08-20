import { renderToBuffer } from "@react-pdf/renderer";
import { OrcamentoPdfDocument, type OrcamentoPdfData } from "./orcamento-pdf";
import { getConfiguracaoDocumento } from "@/server/services/documentos-pdf.service";

interface OrcamentoComRelacoes {
  empresaId: string;
  numero: number;
  versao: number;
  status: string;
  validadeDias: number;
  observacoes: string | null;
  formaPagamento: string | null;
  condicoesPagamento: string | null;
  subtotalCentavos: number;
  descontoCentavos: number;
  totalCentavos: number;
  criadoEm: Date;
  empresa: { nomeFantasia: string; razaoSocial: string; cnpj: string; telefone: string | null; email: string | null };
  cliente: { nome: string; documento: string };
  vendedor: { nome: string };
  itens: { descricao: string; quantidade: number; areaM2: number | null; precoUnitarioCentavos: number; precoTotalCentavos: number }[];
}

export async function renderOrcamentoPdf(orcamento: OrcamentoComRelacoes): Promise<Buffer> {
  const config = await getConfiguracaoDocumento(orcamento.empresaId, "ORCAMENTO");

  const dados: OrcamentoPdfData = {
    numero: orcamento.numero,
    versao: orcamento.versao,
    status: orcamento.status,
    validadeDias: orcamento.validadeDias,
    observacoes: orcamento.observacoes,
    formaPagamento: orcamento.formaPagamento,
    condicoesPagamento: orcamento.condicoesPagamento,
    subtotalCentavos: orcamento.subtotalCentavos,
    descontoCentavos: orcamento.descontoCentavos,
    totalCentavos: orcamento.totalCentavos,
    criadoEm: orcamento.criadoEm.toISOString(),
    empresa: orcamento.empresa,
    cliente: orcamento.cliente,
    vendedor: orcamento.vendedor,
    itens: orcamento.itens,
  };
  return renderToBuffer(OrcamentoPdfDocument({ dados, config }));
}
