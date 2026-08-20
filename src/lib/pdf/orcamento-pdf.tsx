import { Document, Page, Text, View, Image, StyleSheet } from "@react-pdf/renderer";
import { ESCALA_POR_TAMANHO, type TamanhoTexto } from "./blocos";

function formatBRL(centavos: number): string {
  return (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function formatData(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR");
}

export interface OrcamentoPdfData {
  numero: number;
  versao: number;
  status: string;
  validadeDias: number;
  observacoes: string | null;
  formaPagamentoNome: string | null;
  formaPagamento: string | null;
  condicoesPagamento: string | null;
  subtotalCentavos: number;
  descontoCentavos: number;
  totalCentavos: number;
  criadoEm: string;
  empresa: { nomeFantasia: string; razaoSocial: string; cnpj: string; telefone: string | null; email: string | null };
  cliente: { nome: string; documento: string };
  vendedor: { nome: string };
  itens: {
    descricao: string;
    quantidade: number;
    areaM2: number | null;
    precoUnitarioCentavos: number;
    precoTotalCentavos: number;
  }[];
}

export interface ConfigDocumentoPdf {
  template: string;
  blocosVisiveis: Record<string, boolean>;
  ordemExtras: string[];
  tamanhoTexto: TamanhoTexto;
  textoCabecalho: string | null;
  textoRodape: string | null;
  imagemFundoDataUrl?: string | null;
}

const STATUS_LABEL: Record<string, string> = {
  RASCUNHO: "Rascunho",
  ENVIADO: "Aguardando aprovação",
  APROVADO: "Aprovado",
  REJEITADO: "Rejeitado",
  EXPIRADO: "Expirado",
  CONVERTIDO: "Aprovado / em produção",
};

// Opacidade fixa e moderada para a imagem de fundo — garante que o texto por
// cima continue legível independente do que a empresa envie como imagem,
// já que "imagem de fundo" normalmente serve de papel timbrado/marca d'água,
// não de plano de fundo opaco.
const OPACIDADE_FUNDO = 0.16;

function visivel(config: ConfigDocumentoPdf, chave: string): boolean {
  return config.blocosVisiveis[chave] !== false;
}

function extrasEmOrdem(config: ConfigDocumentoPdf): string[] {
  const conhecidas = new Set(["condicoesPagamento", "observacoes", "assinaturaAprovacao"]);
  const ordenadas = config.ordemExtras.filter((c) => conhecidas.has(c));
  const faltantes = [...conhecidas].filter((c) => !ordenadas.includes(c));
  return [...ordenadas, ...faltantes].filter((c) => visivel(config, c));
}

function ImagemFundo({ dataUrl }: { dataUrl?: string | null }) {
  if (!dataUrl) return null;
  return (
    <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} fixed>
      <Image src={dataUrl} style={{ width: "100%", height: "100%", opacity: OPACIDADE_FUNDO }} />
    </View>
  );
}

// ============ TEMPLATE "PADRÃO" ============

function criarStylesPadrao(e: number) {
  return StyleSheet.create({
    page: { padding: 32, fontSize: 10 * e, fontFamily: "Helvetica", color: "#111827" },
    headerRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 16 },
    cabecalhoTexto: { fontSize: 9 * e, color: "#374151", marginBottom: 12, textAlign: "center" },
    empresaNome: { fontSize: 16 * e, fontWeight: 700 },
    empresaInfo: { fontSize: 9 * e, color: "#4b5563", marginTop: 2 },
    tituloOrcamento: { fontSize: 14 * e, fontWeight: 700, textAlign: "right" },
    statusBadge: { fontSize: 9 * e, color: "#4b5563", textAlign: "right", marginTop: 2 },
    secao: { marginBottom: 14 },
    secaoTitulo: { fontSize: 10 * e, fontWeight: 700, marginBottom: 4, color: "#374151" },
    linha: { flexDirection: "row", justifyContent: "space-between", marginBottom: 2 },
    tabela: { marginTop: 4, borderTopWidth: 1, borderTopColor: "#d1d5db" },
    linhaTabela: {
      flexDirection: "row",
      borderBottomWidth: 1,
      borderBottomColor: "#e5e7eb",
      paddingVertical: 6 * e,
    },
    cabecalhoTabela: { flexDirection: "row", paddingVertical: 6 * e, backgroundColor: "#f3f4f6", fontWeight: 700 },
    colDescricao: { flex: 3 },
    colQtd: { flex: 1, textAlign: "right" },
    colValor: { flex: 1.3, textAlign: "right" },
    resumo: { marginTop: 12, alignSelf: "flex-end", width: 220 },
    resumoLinha: { flexDirection: "row", justifyContent: "space-between", marginBottom: 3 },
    resumoTotal: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginTop: 6,
      paddingTop: 6,
      borderTopWidth: 1,
      borderTopColor: "#111827",
    },
    totalLabel: { fontSize: 12 * e, fontWeight: 700 },
    totalValor: { fontSize: 12 * e, fontWeight: 700 },
    assinatura: { marginTop: 28, borderTopWidth: 1, borderTopColor: "#9ca3af", width: 240, paddingTop: 4 },
    assinaturaTexto: { fontSize: 8 * e, color: "#6b7280" },
    rodape: { marginTop: 24, fontSize: 8 * e, color: "#9ca3af", textAlign: "center" },
  });
}

function ExtraPadrao({ chave, dados, s }: { chave: string; dados: OrcamentoPdfData; s: ReturnType<typeof criarStylesPadrao> }) {
  if (chave === "condicoesPagamento" && (dados.formaPagamentoNome || dados.formaPagamento || dados.condicoesPagamento)) {
    return (
      <View style={s.secao}>
        <Text style={s.secaoTitulo}>Forma e condições de pagamento</Text>
        {(dados.formaPagamentoNome || dados.formaPagamento) && (
          <Text>{dados.formaPagamentoNome ?? dados.formaPagamento}</Text>
        )}
        {dados.condicoesPagamento && <Text>{dados.condicoesPagamento}</Text>}
      </View>
    );
  }
  if (chave === "observacoes" && dados.observacoes) {
    return (
      <View style={s.secao}>
        <Text style={s.secaoTitulo}>Observações</Text>
        <Text>{dados.observacoes}</Text>
      </View>
    );
  }
  if (chave === "assinaturaAprovacao") {
    return (
      <View style={s.assinatura}>
        <Text style={s.assinaturaTexto}>Assinatura do cliente — aprovação do orçamento</Text>
      </View>
    );
  }
  return null;
}

function OrcamentoPdfPadrao({ dados, config }: { dados: OrcamentoPdfData; config: ConfigDocumentoPdf }) {
  const s = criarStylesPadrao(ESCALA_POR_TAMANHO[config.tamanhoTexto]);
  return (
    <Document>
      <Page size="A4" style={s.page}>
        <ImagemFundo dataUrl={config.imagemFundoDataUrl} />
        {config.textoCabecalho && <Text style={s.cabecalhoTexto}>{config.textoCabecalho}</Text>}
        <View style={s.headerRow}>
          <View>
            <Text style={s.empresaNome}>{dados.empresa.nomeFantasia}</Text>
            <Text style={s.empresaInfo}>{dados.empresa.razaoSocial}</Text>
            <Text style={s.empresaInfo}>CNPJ: {dados.empresa.cnpj}</Text>
            {dados.empresa.telefone && <Text style={s.empresaInfo}>{dados.empresa.telefone}</Text>}
            {dados.empresa.email && <Text style={s.empresaInfo}>{dados.empresa.email}</Text>}
          </View>
          <View>
            <Text style={s.tituloOrcamento}>
              Orçamento #{dados.numero}
              {dados.versao > 1 ? ` (v${dados.versao})` : ""}
            </Text>
            <Text style={s.statusBadge}>{STATUS_LABEL[dados.status] ?? dados.status}</Text>
            {visivel(config, "validadeEDatas") && (
              <>
                <Text style={s.statusBadge}>Emitido em {formatData(dados.criadoEm)}</Text>
                <Text style={s.statusBadge}>Válido por {dados.validadeDias} dias</Text>
              </>
            )}
          </View>
        </View>

        <View style={s.secao}>
          <Text style={s.secaoTitulo}>Cliente</Text>
          <View style={s.linha}>
            <Text>{dados.cliente.nome}</Text>
            <Text>{dados.cliente.documento}</Text>
          </View>
          {visivel(config, "vendedorResponsavel") && (
            <View style={s.linha}>
              <Text style={{ color: "#6b7280" }}>Vendedor responsável</Text>
              <Text>{dados.vendedor.nome}</Text>
            </View>
          )}
        </View>

        <View style={s.secao}>
          <Text style={s.secaoTitulo}>Itens</Text>
          <View style={s.tabela}>
            <View style={s.cabecalhoTabela}>
              <Text style={s.colDescricao}>Descrição</Text>
              <Text style={s.colQtd}>Qtd.</Text>
              <Text style={s.colValor}>Preço unit.</Text>
              <Text style={s.colValor}>Total</Text>
            </View>
            {dados.itens.map((item, i) => (
              <View style={s.linhaTabela} key={i}>
                <Text style={s.colDescricao}>{item.descricao}</Text>
                <Text style={s.colQtd}>
                  {item.quantidade}
                  {item.areaM2 ? ` (${item.areaM2.toFixed(2)} m²)` : ""}
                </Text>
                <Text style={s.colValor}>{formatBRL(item.precoUnitarioCentavos)}</Text>
                <Text style={s.colValor}>{formatBRL(item.precoTotalCentavos)}</Text>
              </View>
            ))}
          </View>

          <View style={s.resumo}>
            <View style={s.resumoLinha}>
              <Text>Subtotal</Text>
              <Text>{formatBRL(dados.subtotalCentavos)}</Text>
            </View>
            <View style={s.resumoLinha}>
              <Text>Desconto</Text>
              <Text>-{formatBRL(dados.descontoCentavos)}</Text>
            </View>
            <View style={s.resumoTotal}>
              <Text style={s.totalLabel}>Total</Text>
              <Text style={s.totalValor}>{formatBRL(dados.totalCentavos)}</Text>
            </View>
          </View>
        </View>

        {extrasEmOrdem(config).map((chave) => (
          <ExtraPadrao key={chave} chave={chave} dados={dados} s={s} />
        ))}

        <Text style={s.rodape}>{config.textoRodape || `Gerado pelo Sistema Psete — ${formatData(new Date().toISOString())}`}</Text>
      </Page>
    </Document>
  );
}

// ============ TEMPLATE "COMPACTO" ============

function criarStylesCompacto(e: number) {
  return StyleSheet.create({
    page: { padding: 24, fontSize: 8.5 * e, fontFamily: "Helvetica", color: "#111827" },
    cabecalhoTexto: { fontSize: 7 * e, color: "#374151", marginBottom: 6, textAlign: "center" },
    headerRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 10,
      paddingBottom: 8,
      borderBottomWidth: 1.5,
      borderBottomColor: "#111827",
    },
    empresaNome: { fontSize: 13 * e, fontWeight: 700 },
    empresaInfo: { fontSize: 7.5 * e, color: "#4b5563" },
    tituloOrcamento: { fontSize: 12 * e, fontWeight: 700, textAlign: "right" },
    statusBadge: { fontSize: 7.5 * e, color: "#4b5563", textAlign: "right" },
    clienteRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8, fontSize: 8.5 * e },
    secaoTitulo: { fontSize: 8 * e, fontWeight: 700, marginBottom: 3, color: "#374151", textTransform: "uppercase" },
    tabela: { marginTop: 2, borderTopWidth: 1, borderTopColor: "#d1d5db" },
    linhaTabela: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: "#e5e7eb", paddingVertical: 3 * e },
    cabecalhoTabela: { flexDirection: "row", paddingVertical: 3 * e, backgroundColor: "#f3f4f6", fontWeight: 700 },
    colDescricao: { flex: 3 },
    colQtd: { flex: 1, textAlign: "right" },
    colValor: { flex: 1.2, textAlign: "right" },
    rodapeGrid: { flexDirection: "row", justifyContent: "space-between", marginTop: 8 },
    extraColuna: { width: "48%" },
    resumo: { alignSelf: "flex-end", width: 180 },
    resumoLinha: { flexDirection: "row", justifyContent: "space-between", marginBottom: 2, fontSize: 8 * e },
    resumoTotal: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginTop: 4,
      paddingTop: 4,
      borderTopWidth: 1,
      borderTopColor: "#111827",
    },
    totalLabel: { fontSize: 10 * e, fontWeight: 700 },
    totalValor: { fontSize: 10 * e, fontWeight: 700 },
    assinaturaTexto: { fontSize: 7 * e },
    rodape: { marginTop: 14, fontSize: 7 * e, color: "#9ca3af", textAlign: "center" },
  });
}

function ExtraCompacto({ chave, dados, s }: { chave: string; dados: OrcamentoPdfData; s: ReturnType<typeof criarStylesCompacto> }) {
  if (chave === "condicoesPagamento" && (dados.formaPagamentoNome || dados.formaPagamento || dados.condicoesPagamento)) {
    return (
      <View style={s.extraColuna}>
        <Text style={s.secaoTitulo}>Pagamento</Text>
        {(dados.formaPagamentoNome || dados.formaPagamento) && (
          <Text>{dados.formaPagamentoNome ?? dados.formaPagamento}</Text>
        )}
        {dados.condicoesPagamento && <Text>{dados.condicoesPagamento}</Text>}
      </View>
    );
  }
  if (chave === "observacoes" && dados.observacoes) {
    return (
      <View style={s.extraColuna}>
        <Text style={s.secaoTitulo}>Observações</Text>
        <Text>{dados.observacoes}</Text>
      </View>
    );
  }
  if (chave === "assinaturaAprovacao") {
    return (
      <View style={[s.extraColuna, { borderTopWidth: 1, borderTopColor: "#9ca3af", paddingTop: 3, marginTop: 10 }]}>
        <Text style={s.assinaturaTexto}>Assinatura do cliente</Text>
      </View>
    );
  }
  return null;
}

function OrcamentoPdfCompacto({ dados, config }: { dados: OrcamentoPdfData; config: ConfigDocumentoPdf }) {
  const s = criarStylesCompacto(ESCALA_POR_TAMANHO[config.tamanhoTexto]);
  const extras = extrasEmOrdem(config);
  return (
    <Document>
      <Page size="A4" style={s.page}>
        <ImagemFundo dataUrl={config.imagemFundoDataUrl} />
        {config.textoCabecalho && <Text style={s.cabecalhoTexto}>{config.textoCabecalho}</Text>}
        <View style={s.headerRow}>
          <View>
            <Text style={s.empresaNome}>{dados.empresa.nomeFantasia}</Text>
            <Text style={s.empresaInfo}>
              CNPJ {dados.empresa.cnpj}
              {dados.empresa.telefone ? ` · ${dados.empresa.telefone}` : ""}
            </Text>
          </View>
          <View>
            <Text style={s.tituloOrcamento}>
              Orçamento #{dados.numero}
              {dados.versao > 1 ? ` v${dados.versao}` : ""} · {STATUS_LABEL[dados.status] ?? dados.status}
            </Text>
            {visivel(config, "validadeEDatas") && (
              <Text style={s.statusBadge}>
                {formatData(dados.criadoEm)} · válido {dados.validadeDias}d
              </Text>
            )}
          </View>
        </View>

        <View style={s.clienteRow}>
          <Text>
            {dados.cliente.nome} · {dados.cliente.documento}
          </Text>
          {visivel(config, "vendedorResponsavel") && <Text style={{ color: "#6b7280" }}>{dados.vendedor.nome}</Text>}
        </View>

        <View style={s.tabela}>
          <View style={s.cabecalhoTabela}>
            <Text style={s.colDescricao}>Descrição</Text>
            <Text style={s.colQtd}>Qtd.</Text>
            <Text style={s.colValor}>Unit.</Text>
            <Text style={s.colValor}>Total</Text>
          </View>
          {dados.itens.map((item, i) => (
            <View style={s.linhaTabela} key={i}>
              <Text style={s.colDescricao}>{item.descricao}</Text>
              <Text style={s.colQtd}>
                {item.quantidade}
                {item.areaM2 ? ` (${item.areaM2.toFixed(2)}m²)` : ""}
              </Text>
              <Text style={s.colValor}>{formatBRL(item.precoUnitarioCentavos)}</Text>
              <Text style={s.colValor}>{formatBRL(item.precoTotalCentavos)}</Text>
            </View>
          ))}
        </View>

        <View style={s.resumo}>
          <View style={s.resumoLinha}>
            <Text>Subtotal</Text>
            <Text>{formatBRL(dados.subtotalCentavos)}</Text>
          </View>
          <View style={s.resumoLinha}>
            <Text>Desconto</Text>
            <Text>-{formatBRL(dados.descontoCentavos)}</Text>
          </View>
          <View style={s.resumoTotal}>
            <Text style={s.totalLabel}>Total</Text>
            <Text style={s.totalValor}>{formatBRL(dados.totalCentavos)}</Text>
          </View>
        </View>

        {extras.length > 0 && (
          <View style={s.rodapeGrid}>
            {extras.map((chave) => (
              <ExtraCompacto key={chave} chave={chave} dados={dados} s={s} />
            ))}
          </View>
        )}

        <Text style={s.rodape}>{config.textoRodape || "Gerado pelo Sistema Psete"}</Text>
      </Page>
    </Document>
  );
}

export function OrcamentoPdfDocument({ dados, config }: { dados: OrcamentoPdfData; config: ConfigDocumentoPdf }) {
  if (config.template === "COMPACTO") return <OrcamentoPdfCompacto dados={dados} config={config} />;
  return <OrcamentoPdfPadrao dados={dados} config={config} />;
}
