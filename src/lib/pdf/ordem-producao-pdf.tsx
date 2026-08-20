import { Document, Page, Text, View, StyleSheet, Image } from "@react-pdf/renderer";
import { ESCALA_POR_TAMANHO, type TamanhoTexto } from "./blocos";

function formatData(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("pt-BR");
}

function formatBRL(centavos: number): string {
  return (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

const PRIORIDADE_LABEL: Record<string, string> = {
  BAIXA: "Baixa",
  NORMAL: "Normal",
  ALTA: "Alta",
  URGENTE: "URGENTE",
};

// Opacidade fixa e moderada para a imagem de fundo — mantém o texto legível
// independente do que a empresa envie como imagem (papel timbrado/marca d'água).
const OPACIDADE_FUNDO = 0.16;

export interface OrdemProducaoPdfData {
  numero: number;
  colunaAtual: string;
  prioridade: string;
  prazoEntrega: string | null;
  observacoes: string | null;
  criadoEm: string;
  qrCodeDataUrl: string | null;
  linkPublico: string | null;
  empresa: { nomeFantasia: string; cnpj: string; telefone: string | null };
  cliente: { nome: string; telefone: string | null };
  enderecoEntrega: {
    logradouro: string;
    numero: string | null;
    bairro: string | null;
    cidade: string;
    uf: string;
  } | null;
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
  formaPagamentoNome: string | null;
  condicoesPagamento: string | null;
  etapas: { descricao: string; concluida: boolean }[];
  responsaveis: { nome: string }[];
}

export interface ConfigDocumentoPdf {
  template: string;
  blocosVisiveis: Record<string, boolean>;
  ordemExtras: string[];
  tamanhoTexto: TamanhoTexto;
  textoCabecalho: string | null;
  textoRodape: string | null;
  mostrarValores: boolean;
  imagemFundoDataUrl?: string | null;
}

function visivel(config: ConfigDocumentoPdf, chave: string): boolean {
  return config.blocosVisiveis[chave] !== false;
}

function extrasEmOrdem(config: ConfigDocumentoPdf): string[] {
  const conhecidas = new Set(["dadosCliente", "enderecoEntrega", "checklistEtapas", "responsaveisAtribuidos", "observacoesProducao"]);
  const ordenadas = config.ordemExtras.filter((c) => conhecidas.has(c));
  const faltantes = [...conhecidas].filter((c) => !ordenadas.includes(c));
  return [...ordenadas, ...faltantes].filter((c) => visivel(config, c));
}

function enderecoTexto(end: OrdemProducaoPdfData["enderecoEntrega"]): string {
  if (!end) return "—";
  return `${end.logradouro}${end.numero ? `, ${end.numero}` : ""}${end.bairro ? ` — ${end.bairro}` : ""}, ${end.cidade}/${end.uf}`;
}

function ImagemFundo({ dataUrl }: { dataUrl?: string | null }) {
  if (!dataUrl) return null;
  return (
    <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} fixed>
      <Image src={dataUrl} style={{ width: "100%", height: "100%", opacity: OPACIDADE_FUNDO }} />
    </View>
  );
}

// ============ TEMPLATE "CHÃO DE FÁBRICA" ============
// Pensado para ser impresso e acompanhar a OS fisicamente na produção:
// fontes grandes (legíveis a distância/com as mãos sujas), checklist com caixas
// grandes para marcar a caneta, e QR code de destaque para trocar status sem
// precisar abrir o sistema. mostrarValores liga a "OS completa" (comprovante
// para o cliente, com preços) — por padrão fica desligado ("OS técnica").

function criarStylesFabrica(e: number) {
  return StyleSheet.create({
    page: { padding: 28, fontSize: 12 * e, fontFamily: "Helvetica", color: "#111827" },
    cabecalhoTexto: { fontSize: 10 * e, color: "#374151", marginBottom: 10, textAlign: "center" },
    headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
    numeroOP: { fontSize: 32 * e, fontWeight: 700 },
    empresaNome: { fontSize: 11 * e, color: "#4b5563", marginTop: 2 },
    prioridadeBadge: { fontSize: 14 * e, fontWeight: 700, textAlign: "right" },
    prioridadeUrgente: { color: "#b91c1c" },
    prazoTexto: { fontSize: 12 * e, textAlign: "right", marginTop: 4 },
    qrBox: { alignItems: "center", marginLeft: 16 },
    qrImagem: { width: 90, height: 90 },
    qrLegenda: { fontSize: 7 * e, color: "#6b7280", marginTop: 3, textAlign: "center", width: 100 },
    divisor: { borderBottomWidth: 2, borderBottomColor: "#111827", marginVertical: 12 },
    secao: { marginBottom: 14 },
    secaoTitulo: { fontSize: 13 * e, fontWeight: 700, marginBottom: 6, textTransform: "uppercase", color: "#111827" },
    clienteNome: { fontSize: 16 * e, fontWeight: 700 },
    clienteInfo: { fontSize: 11 * e, color: "#374151", marginTop: 2 },
    tabela: { marginTop: 4, borderTopWidth: 1.5, borderTopColor: "#111827" },
    cabecalhoTabela: {
      flexDirection: "row",
      paddingVertical: 6 * e,
      backgroundColor: "#f3f4f6",
      fontWeight: 700,
      fontSize: 11 * e,
    },
    linhaTabela: {
      flexDirection: "row",
      borderBottomWidth: 1,
      borderBottomColor: "#d1d5db",
      paddingVertical: 8 * e,
      fontSize: 12 * e,
    },
    colDescricao: { flex: 3 },
    colQtd: { flex: 1, textAlign: "right" },
    colDim: { flex: 1.4, textAlign: "right" },
    colValor: { flex: 1.4, textAlign: "right" },
    resumo: { marginTop: 10, alignSelf: "flex-end", width: 220 },
    resumoTotal: {
      flexDirection: "row",
      justifyContent: "space-between",
      paddingTop: 6,
      borderTopWidth: 1,
      borderTopColor: "#111827",
    },
    totalLabel: { fontSize: 14 * e, fontWeight: 700 },
    totalValor: { fontSize: 14 * e, fontWeight: 700 },
    etapaLinha: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
    checkbox: { width: 16, height: 16, borderWidth: 1.5, borderColor: "#111827", marginRight: 8 },
    checkboxMarcado: { backgroundColor: "#111827" },
    etapaTexto: { fontSize: 12 * e },
    etapaTextoConcluida: { textDecoration: "line-through", color: "#6b7280" },
    responsaveisTexto: { fontSize: 12 * e },
    observacoesTexto: { fontSize: 12 * e, backgroundColor: "#fef9c3", padding: 8, borderRadius: 2 },
    assinaturaRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 28 },
    assinaturaBox: { width: "45%", borderTopWidth: 1, borderTopColor: "#111827", paddingTop: 4 },
    assinaturaLabel: { fontSize: 9 * e, color: "#6b7280" },
    rodape: { marginTop: 16, fontSize: 8 * e, color: "#9ca3af", textAlign: "center" },
  });
}

function ExtraFabrica({ chave, dados, s }: { chave: string; dados: OrdemProducaoPdfData; s: ReturnType<typeof criarStylesFabrica> }) {
  if (chave === "dadosCliente") {
    return (
      <View style={s.secao}>
        <Text style={s.secaoTitulo}>Cliente</Text>
        <Text style={s.clienteNome}>{dados.cliente.nome}</Text>
        {dados.cliente.telefone && <Text style={s.clienteInfo}>{dados.cliente.telefone}</Text>}
      </View>
    );
  }
  if (chave === "enderecoEntrega" && dados.enderecoEntrega) {
    return (
      <View style={s.secao}>
        <Text style={s.secaoTitulo}>Endereço de entrega</Text>
        <Text style={s.clienteInfo}>{enderecoTexto(dados.enderecoEntrega)}</Text>
      </View>
    );
  }
  if (chave === "checklistEtapas" && dados.etapas.length > 0) {
    return (
      <View style={s.secao}>
        <Text style={s.secaoTitulo}>Checklist de produção</Text>
        {dados.etapas.map((etapa, i) => (
          <View style={s.etapaLinha} key={i}>
            <View style={etapa.concluida ? [s.checkbox, s.checkboxMarcado] : s.checkbox} />
            <Text style={etapa.concluida ? [s.etapaTexto, s.etapaTextoConcluida] : s.etapaTexto}>{etapa.descricao}</Text>
          </View>
        ))}
      </View>
    );
  }
  if (chave === "responsaveisAtribuidos" && dados.responsaveis.length > 0) {
    return (
      <View style={s.secao}>
        <Text style={s.secaoTitulo}>Responsáveis</Text>
        <Text style={s.responsaveisTexto}>{dados.responsaveis.map((r) => r.nome).join(", ")}</Text>
      </View>
    );
  }
  if (chave === "observacoesProducao" && dados.observacoes) {
    return (
      <View style={s.secao}>
        <Text style={s.secaoTitulo}>Observações de produção</Text>
        <Text style={s.observacoesTexto}>{dados.observacoes}</Text>
      </View>
    );
  }
  return null;
}

function OrdemProducaoPdfChaoDeFabrica({ dados, config }: { dados: OrdemProducaoPdfData; config: ConfigDocumentoPdf }) {
  const s = criarStylesFabrica(ESCALA_POR_TAMANHO[config.tamanhoTexto]);
  const urgente = dados.prioridade === "URGENTE";
  return (
    <Document>
      <Page size="A4" style={s.page}>
        <ImagemFundo dataUrl={config.imagemFundoDataUrl} />
        {config.textoCabecalho && <Text style={s.cabecalhoTexto}>{config.textoCabecalho}</Text>}
        <View style={s.headerRow}>
          <View>
            <Text style={s.numeroOP}>
              OS #{dados.numero}
              {config.mostrarValores ? " — Comprovante do pedido" : ""}
            </Text>
            <Text style={s.empresaNome}>{dados.empresa.nomeFantasia}</Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
            <View>
              <Text style={urgente ? [s.prioridadeBadge, s.prioridadeUrgente] : s.prioridadeBadge}>
                Prioridade: {PRIORIDADE_LABEL[dados.prioridade] ?? dados.prioridade}
              </Text>
              <Text style={s.prazoTexto}>Prazo: {formatData(dados.prazoEntrega)}</Text>
              <Text style={s.prazoTexto}>Etapa atual: {dados.colunaAtual}</Text>
            </View>
            {config.blocosVisiveis.qrCodeStatus !== false && dados.qrCodeDataUrl && (
              <View style={s.qrBox}>
                <Image src={dados.qrCodeDataUrl} style={s.qrImagem} />
                <Text style={s.qrLegenda}>Escaneie para atualizar o status desta OS</Text>
              </View>
            )}
          </View>
        </View>

        <View style={s.divisor} />

        <View style={s.secao}>
          <Text style={s.secaoTitulo}>Itens</Text>
          <View style={s.tabela}>
            <View style={s.cabecalhoTabela}>
              <Text style={s.colDescricao}>Descrição</Text>
              <Text style={s.colDim}>Dimensões</Text>
              <Text style={s.colQtd}>Qtd.</Text>
              {config.mostrarValores && <Text style={s.colValor}>Valor</Text>}
            </View>
            {dados.itens.map((item, i) => (
              <View style={s.linhaTabela} key={i}>
                <Text style={s.colDescricao}>{item.descricao}</Text>
                <Text style={s.colDim}>
                  {item.largura && item.altura
                    ? `${item.largura.toFixed(2)} × ${item.altura.toFixed(2)} m`
                    : item.areaM2
                      ? `${item.areaM2.toFixed(2)} m²`
                      : "—"}
                </Text>
                <Text style={s.colQtd}>{item.quantidade}</Text>
                {config.mostrarValores && <Text style={s.colValor}>{formatBRL(item.precoTotalCentavos)}</Text>}
              </View>
            ))}
          </View>

          {config.mostrarValores && (
            <View style={s.resumo}>
              <View style={s.resumoTotal}>
                <Text style={s.totalLabel}>Total</Text>
                <Text style={s.totalValor}>{formatBRL(dados.totalCentavos)}</Text>
              </View>
            </View>
          )}
        </View>

        {config.mostrarValores && (dados.formaPagamentoNome || dados.condicoesPagamento) && (
          <View style={s.secao}>
            <Text style={s.secaoTitulo}>Forma e condições de pagamento</Text>
            {dados.formaPagamentoNome && <Text style={s.clienteInfo}>{dados.formaPagamentoNome}</Text>}
            {dados.condicoesPagamento && <Text style={s.clienteInfo}>{dados.condicoesPagamento}</Text>}
          </View>
        )}

        {extrasEmOrdem(config).map((chave) => (
          <ExtraFabrica key={chave} chave={chave} dados={dados} s={s} />
        ))}

        {config.blocosVisiveis.campoAssinaturaConferencia !== false && (
          <View style={s.assinaturaRow}>
            <View style={s.assinaturaBox}>
              <Text style={s.assinaturaLabel}>{config.mostrarValores ? "Recebido por / Data" : "Conferido por / Data"}</Text>
            </View>
            <View style={s.assinaturaBox}>
              <Text style={s.assinaturaLabel}>Entregue por / Data</Text>
            </View>
          </View>
        )}

        <Text style={s.rodape}>{config.textoRodape || `Gerado pelo Sistema Psete — ${formatData(new Date().toISOString())}`}</Text>
      </Page>
    </Document>
  );
}

// ============ TEMPLATE "SIMPLIFICADO" ============

function criarStylesSimples(e: number) {
  return StyleSheet.create({
    page: { padding: 28, fontSize: 10 * e, fontFamily: "Helvetica", color: "#111827" },
    cabecalhoTexto: { fontSize: 8 * e, color: "#374151", marginBottom: 8, textAlign: "center" },
    headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
    numeroOP: { fontSize: 18 * e, fontWeight: 700 },
    meta: { fontSize: 9 * e, color: "#4b5563" },
    qrImagem: { width: 64, height: 64 },
    tabela: { marginTop: 4, borderTopWidth: 1, borderTopColor: "#d1d5db" },
    cabecalhoTabela: { flexDirection: "row", paddingVertical: 5 * e, backgroundColor: "#f3f4f6", fontWeight: 700 },
    linhaTabela: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#e5e7eb", paddingVertical: 5 * e },
    colDescricao: { flex: 3 },
    colDim: { flex: 1.3, textAlign: "right" },
    colQtd: { flex: 1, textAlign: "right" },
    colValor: { flex: 1.3, textAlign: "right" },
    totalRow: { flexDirection: "row", justifyContent: "flex-end", marginTop: 6 },
    totalLabel: { fontSize: 11 * e, fontWeight: 700 },
    rodape: { marginTop: 16, fontSize: 8 * e, color: "#9ca3af", textAlign: "center" },
  });
}

function OrdemProducaoPdfSimplificado({ dados, config }: { dados: OrdemProducaoPdfData; config: ConfigDocumentoPdf }) {
  const s = criarStylesSimples(ESCALA_POR_TAMANHO[config.tamanhoTexto]);
  return (
    <Document>
      <Page size="A4" style={s.page}>
        <ImagemFundo dataUrl={config.imagemFundoDataUrl} />
        {config.textoCabecalho && <Text style={s.cabecalhoTexto}>{config.textoCabecalho}</Text>}
        <View style={s.headerRow}>
          <View>
            <Text style={s.numeroOP}>
              OS #{dados.numero} — {dados.cliente.nome}
            </Text>
            <Text style={s.meta}>
              Prioridade {PRIORIDADE_LABEL[dados.prioridade] ?? dados.prioridade} · Prazo {formatData(dados.prazoEntrega)} ·{" "}
              {dados.colunaAtual}
            </Text>
          </View>
          {config.blocosVisiveis.qrCodeStatus !== false && dados.qrCodeDataUrl && (
            <Image src={dados.qrCodeDataUrl} style={s.qrImagem} />
          )}
        </View>

        <View style={s.tabela}>
          <View style={s.cabecalhoTabela}>
            <Text style={s.colDescricao}>Descrição</Text>
            <Text style={s.colDim}>Dimensões</Text>
            <Text style={s.colQtd}>Qtd.</Text>
            {config.mostrarValores && <Text style={s.colValor}>Valor</Text>}
          </View>
          {dados.itens.map((item, i) => (
            <View style={s.linhaTabela} key={i}>
              <Text style={s.colDescricao}>{item.descricao}</Text>
              <Text style={s.colDim}>
                {item.largura && item.altura ? `${item.largura.toFixed(2)}×${item.altura.toFixed(2)}m` : "—"}
              </Text>
              <Text style={s.colQtd}>{item.quantidade}</Text>
              {config.mostrarValores && <Text style={s.colValor}>{formatBRL(item.precoTotalCentavos)}</Text>}
            </View>
          ))}
        </View>

        {config.mostrarValores && (dados.formaPagamentoNome || dados.condicoesPagamento) && (
          <Text style={s.meta}>
            {[dados.formaPagamentoNome, dados.condicoesPagamento].filter(Boolean).join(" · ")}
          </Text>
        )}

        {config.mostrarValores && (
          <View style={s.totalRow}>
            <Text style={s.totalLabel}>Total: {formatBRL(dados.totalCentavos)}</Text>
          </View>
        )}

        <Text style={s.rodape}>{config.textoRodape || "Gerado pelo Sistema Psete"}</Text>
      </Page>
    </Document>
  );
}

export function OrdemProducaoPdfDocument({ dados, config }: { dados: OrdemProducaoPdfData; config: ConfigDocumentoPdf }) {
  if (config.template === "SIMPLIFICADO") return <OrdemProducaoPdfSimplificado dados={dados} config={config} />;
  return <OrdemProducaoPdfChaoDeFabrica dados={dados} config={config} />;
}
