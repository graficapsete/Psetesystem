import { renderToBuffer } from "@react-pdf/renderer";
import { OrcamentoPdfDocument, type OrcamentoPdfData } from "./orcamento-pdf";
import { getConfiguracaoDocumento, getImagemFundoBase64 } from "@/server/services/documentos-pdf.service";
import type { TamanhoTexto } from "@/lib/pdf/blocos";

interface OrcamentoComRelacoes {
  empresaId: string;
  numero: number;
  versao: number;
  status: string;
  validadeDias: number;
  observacoes: string | null;
  formaPagamento: string | null;
  formaPagamentoRef: { nome: string } | null;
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
  const [config, imagemFundoDataUrl] = await Promise.all([
    getConfiguracaoDocumento(orcamento.empresaId, "ORCAMENTO"),
    getImagemFundoBase64(orcamento.empresaId, "ORCAMENTO"),
  ]);

  const dados: OrcamentoPdfData = {
    numero: orcamento.numero,
    versao: orcamento.versao,
    status: orcamento.status,
    validadeDias: orcamento.validadeDias,
    observacoes: orcamento.observacoes,
    formaPagamentoNome: orcamento.formaPagamentoRef?.nome ?? null,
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
  return renderToBuffer(
    OrcamentoPdfDocument({
      dados,
      config: {
        template: config.template,
        blocosVisiveis: config.blocosVisiveis,
        ordemExtras: config.ordemExtras,
        tamanhoTexto: config.tamanhoTexto as TamanhoTexto,
        textoCabecalho: config.textoCabecalho,
        textoRodape: config.textoRodape,
        imagemFundoDataUrl,
      },
    }),
  );
}
