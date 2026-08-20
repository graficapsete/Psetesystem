import { renderToBuffer } from "@react-pdf/renderer";
import QRCode from "qrcode";
import { OrdemProducaoPdfDocument, type OrdemProducaoPdfData } from "./ordem-producao-pdf";
import { getConfiguracaoDocumento, getImagemFundoBase64 } from "@/server/services/documentos-pdf.service";
import type { TamanhoTexto } from "@/lib/pdf/blocos";

interface OrdemProducaoComRelacoes {
  empresaId: string;
  numero: number;
  prioridade: string;
  prazoEntrega: Date | null;
  observacoes: string | null;
  criadoEm: Date;
  empresa: { nomeFantasia: string; cnpj: string; telefone: string | null };
  coluna: { nome: string };
  orcamento: {
    cliente: { nome: string; telefone: string | null };
    enderecoEntrega: { logradouro: string; numero: string | null; bairro: string | null; cidade: string; uf: string } | null;
    itens: {
      descricao: string;
      quantidade: number;
      largura: number | null;
      altura: number | null;
      areaM2: number | null;
      precoUnitarioCentavos: number;
      precoTotalCentavos: number;
    }[];
    totalCentavos: number;
    formaPagamentoRef: { nome: string } | null;
    condicoesPagamento: string | null;
  };
  etapas: { descricao: string; concluida: boolean }[];
  responsaveis: { funcionario: { nome: string } }[];
}

export async function renderOrdemProducaoPdf(
  ordem: OrdemProducaoComRelacoes,
  linkPublico: string | null,
  mostrarValores?: boolean,
): Promise<Buffer> {
  const config = await getConfiguracaoDocumento(ordem.empresaId, "ORDEM_PRODUCAO");
  const [qrCodeDataUrl, imagemFundoDataUrl] = await Promise.all([
    linkPublico ? QRCode.toDataURL(linkPublico, { margin: 1, width: 300 }) : Promise.resolve(null),
    getImagemFundoBase64(ordem.empresaId, "ORDEM_PRODUCAO"),
  ]);

  const dados: OrdemProducaoPdfData = {
    numero: ordem.numero,
    colunaAtual: ordem.coluna.nome,
    prioridade: ordem.prioridade,
    prazoEntrega: ordem.prazoEntrega ? ordem.prazoEntrega.toISOString() : null,
    observacoes: ordem.observacoes,
    criadoEm: ordem.criadoEm.toISOString(),
    qrCodeDataUrl,
    linkPublico,
    empresa: ordem.empresa,
    cliente: ordem.orcamento.cliente,
    enderecoEntrega: ordem.orcamento.enderecoEntrega,
    itens: ordem.orcamento.itens,
    totalCentavos: ordem.orcamento.totalCentavos,
    formaPagamentoNome: ordem.orcamento.formaPagamentoRef?.nome ?? null,
    condicoesPagamento: ordem.orcamento.condicoesPagamento,
    etapas: ordem.etapas,
    responsaveis: ordem.responsaveis.map((r) => ({ nome: r.funcionario.nome })),
  };

  return renderToBuffer(
    OrdemProducaoPdfDocument({
      dados,
      config: {
        template: config.template,
        blocosVisiveis: config.blocosVisiveis,
        ordemExtras: config.ordemExtras,
        tamanhoTexto: config.tamanhoTexto as TamanhoTexto,
        textoCabecalho: config.textoCabecalho,
        textoRodape: config.textoRodape,
        mostrarValores: mostrarValores ?? config.mostrarValoresPadrao,
        imagemFundoDataUrl,
      },
    }),
  );
}
