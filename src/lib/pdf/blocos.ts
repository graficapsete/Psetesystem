// Dados puros (sem Prisma) — importável tanto pelo editor de configuração (client)
// quanto pelos renderizadores de PDF (server), igual ao padrão já usado em
// dashboard-periodos.ts e biblioteca-catalogo.ts.

export type TipoDocumentoPdf = "ORCAMENTO" | "ORDEM_PRODUCAO";

export interface DefinicaoBloco {
  chave: string;
  label: string;
  descricao?: string;
  /** Sempre visível — não aparece na lista de toggle do editor. */
  fixo?: boolean;
  /** Valor padrão quando a empresa ainda não configurou nada (blocos não-fixos). */
  padraoVisivel?: boolean;
  /** Aparece na lista de arrastar-para-reordenar do editor. */
  reordenavel?: boolean;
}

export interface DefinicaoTemplate {
  chave: string;
  nome: string;
  descricao: string;
}

export const BLOCOS_ORCAMENTO: DefinicaoBloco[] = [
  { chave: "dadosEmpresaCliente", label: "Cabeçalho, empresa e cliente", fixo: true },
  { chave: "tabelaItens", label: "Tabela de itens e resumo de valores", fixo: true },
  { chave: "vendedorResponsavel", label: "Vendedor responsável", padraoVisivel: true },
  { chave: "validadeEDatas", label: "Validade e data de emissão", padraoVisivel: true },
  { chave: "condicoesPagamento", label: "Forma e condições de pagamento", padraoVisivel: false, reordenavel: true },
  { chave: "observacoes", label: "Observações", padraoVisivel: true, reordenavel: true },
  {
    chave: "assinaturaAprovacao",
    label: "Linha para assinatura do cliente",
    padraoVisivel: false,
    reordenavel: true,
  },
];

export const BLOCOS_ORDEM_PRODUCAO: DefinicaoBloco[] = [
  { chave: "cabecalhoOP", label: "Cabeçalho, número da OP e prazo", fixo: true },
  { chave: "itensProducao", label: "Tabela de itens de produção", fixo: true },
  { chave: "dadosCliente", label: "Dados do cliente", padraoVisivel: true, reordenavel: true },
  { chave: "enderecoEntrega", label: "Endereço de entrega", padraoVisivel: true, reordenavel: true },
  {
    chave: "checklistEtapas",
    label: "Checklist de etapas de produção",
    padraoVisivel: true,
    reordenavel: true,
  },
  {
    chave: "responsaveisAtribuidos",
    label: "Responsáveis atribuídos",
    padraoVisivel: true,
    reordenavel: true,
  },
  { chave: "observacoesProducao", label: "Observações de produção", padraoVisivel: true, reordenavel: true },
  { chave: "qrCodeStatus", label: "QR code para troca rápida de status", padraoVisivel: true },
  { chave: "campoAssinaturaConferencia", label: "Campo de assinatura / conferência", padraoVisivel: true },
];

export const BLOCOS_POR_TIPO: Record<TipoDocumentoPdf, DefinicaoBloco[]> = {
  ORCAMENTO: BLOCOS_ORCAMENTO,
  ORDEM_PRODUCAO: BLOCOS_ORDEM_PRODUCAO,
};

export const TEMPLATES_ORCAMENTO: DefinicaoTemplate[] = [
  { chave: "PADRAO", nome: "Padrão", descricao: "Layout equilibrado entre informação e espaço em branco." },
  { chave: "COMPACTO", nome: "Compacto", descricao: "Mais denso — cabe mais itens numa página só." },
];

export const TEMPLATES_ORDEM_PRODUCAO: DefinicaoTemplate[] = [
  {
    chave: "CHAO_DE_FABRICA",
    nome: "Chão de Fábrica",
    descricao: "Fontes grandes, checklist e QR code em destaque — pensado para impressão A4 na produção.",
  },
  { chave: "SIMPLIFICADO", nome: "Simplificado", descricao: "Só o essencial: itens, prazo e QR code." },
];

export const TEMPLATES_POR_TIPO: Record<TipoDocumentoPdf, DefinicaoTemplate[]> = {
  ORCAMENTO: TEMPLATES_ORCAMENTO,
  ORDEM_PRODUCAO: TEMPLATES_ORDEM_PRODUCAO,
};

export const TEMPLATE_PADRAO_POR_TIPO: Record<TipoDocumentoPdf, string> = {
  ORCAMENTO: "PADRAO",
  ORDEM_PRODUCAO: "CHAO_DE_FABRICA",
};

export const TAMANHOS_TEXTO = ["PEQUENO", "MEDIO", "GRANDE"] as const;
export type TamanhoTexto = (typeof TAMANHOS_TEXTO)[number];

export const ESCALA_POR_TAMANHO: Record<TamanhoTexto, number> = {
  PEQUENO: 0.88,
  MEDIO: 1,
  GRANDE: 1.18,
};

export function defaultsConfiguracaoDocumento(tipo: TipoDocumentoPdf) {
  const blocos = BLOCOS_POR_TIPO[tipo];
  return {
    template: TEMPLATE_PADRAO_POR_TIPO[tipo],
    blocosVisiveis: Object.fromEntries(
      blocos.filter((b) => !b.fixo).map((b) => [b.chave, b.padraoVisivel ?? true]),
    ) as Record<string, boolean>,
    ordemExtras: blocos.filter((b) => b.reordenavel).map((b) => b.chave),
    tamanhoTexto: "MEDIO" as TamanhoTexto,
    textoCabecalho: null as string | null,
    textoRodape: null as string | null,
    mostrarValoresPadrao: false,
    imagemFundo: null as { nomeArquivo: string; mimeType: string } | null,
  };
}
