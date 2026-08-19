import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";

const styles = StyleSheet.create({
  page: { padding: 32, fontSize: 10, fontFamily: "Helvetica", color: "#111827" },
  headerRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 16 },
  empresaNome: { fontSize: 16, fontWeight: 700 },
  empresaInfo: { fontSize: 9, color: "#4b5563", marginTop: 2 },
  tituloOrcamento: { fontSize: 14, fontWeight: 700, textAlign: "right" },
  statusBadge: { fontSize: 9, color: "#4b5563", textAlign: "right", marginTop: 2 },
  secao: { marginBottom: 14 },
  secaoTitulo: { fontSize: 10, fontWeight: 700, marginBottom: 4, color: "#374151" },
  linha: { flexDirection: "row", justifyContent: "space-between", marginBottom: 2 },
  tabela: { marginTop: 4, borderTopWidth: 1, borderTopColor: "#d1d5db" },
  linhaTabela: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#e5e7eb", paddingVertical: 6 },
  cabecalhoTabela: { flexDirection: "row", paddingVertical: 6, backgroundColor: "#f3f4f6", fontWeight: 700 },
  colDescricao: { flex: 3 },
  colQtd: { flex: 1, textAlign: "right" },
  colValor: { flex: 1.3, textAlign: "right" },
  resumo: { marginTop: 12, alignSelf: "flex-end", width: 220 },
  resumoLinha: { flexDirection: "row", justifyContent: "space-between", marginBottom: 3 },
  resumoTotal: { flexDirection: "row", justifyContent: "space-between", marginTop: 6, paddingTop: 6, borderTopWidth: 1, borderTopColor: "#111827" },
  totalLabel: { fontSize: 12, fontWeight: 700 },
  totalValor: { fontSize: 12, fontWeight: 700 },
  rodape: { marginTop: 24, fontSize: 8, color: "#9ca3af", textAlign: "center" },
});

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

const STATUS_LABEL: Record<string, string> = {
  RASCUNHO: "Rascunho",
  ENVIADO: "Aguardando aprovação",
  APROVADO: "Aprovado",
  REJEITADO: "Rejeitado",
  EXPIRADO: "Expirado",
  CONVERTIDO: "Aprovado / em produção",
};

export function OrcamentoPdfDocument({ dados }: { dados: OrcamentoPdfData }) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.empresaNome}>{dados.empresa.nomeFantasia}</Text>
            <Text style={styles.empresaInfo}>{dados.empresa.razaoSocial}</Text>
            <Text style={styles.empresaInfo}>CNPJ: {dados.empresa.cnpj}</Text>
            {dados.empresa.telefone && <Text style={styles.empresaInfo}>{dados.empresa.telefone}</Text>}
            {dados.empresa.email && <Text style={styles.empresaInfo}>{dados.empresa.email}</Text>}
          </View>
          <View>
            <Text style={styles.tituloOrcamento}>
              Orçamento #{dados.numero}
              {dados.versao > 1 ? ` (v${dados.versao})` : ""}
            </Text>
            <Text style={styles.statusBadge}>{STATUS_LABEL[dados.status] ?? dados.status}</Text>
            <Text style={styles.statusBadge}>Emitido em {formatData(dados.criadoEm)}</Text>
            <Text style={styles.statusBadge}>Válido por {dados.validadeDias} dias</Text>
          </View>
        </View>

        <View style={styles.secao}>
          <Text style={styles.secaoTitulo}>Cliente</Text>
          <View style={styles.linha}>
            <Text>{dados.cliente.nome}</Text>
            <Text>{dados.cliente.documento}</Text>
          </View>
          <View style={styles.linha}>
            <Text style={{ color: "#6b7280" }}>Vendedor responsável</Text>
            <Text>{dados.vendedor.nome}</Text>
          </View>
        </View>

        <View style={styles.secao}>
          <Text style={styles.secaoTitulo}>Itens</Text>
          <View style={styles.tabela}>
            <View style={styles.cabecalhoTabela}>
              <Text style={styles.colDescricao}>Descrição</Text>
              <Text style={styles.colQtd}>Qtd.</Text>
              <Text style={styles.colValor}>Preço unit.</Text>
              <Text style={styles.colValor}>Total</Text>
            </View>
            {dados.itens.map((item, i) => (
              <View style={styles.linhaTabela} key={i}>
                <Text style={styles.colDescricao}>{item.descricao}</Text>
                <Text style={styles.colQtd}>
                  {item.quantidade}
                  {item.areaM2 ? ` (${item.areaM2.toFixed(2)} m²)` : ""}
                </Text>
                <Text style={styles.colValor}>{formatBRL(item.precoUnitarioCentavos)}</Text>
                <Text style={styles.colValor}>{formatBRL(item.precoTotalCentavos)}</Text>
              </View>
            ))}
          </View>

          <View style={styles.resumo}>
            <View style={styles.resumoLinha}>
              <Text>Subtotal</Text>
              <Text>{formatBRL(dados.subtotalCentavos)}</Text>
            </View>
            <View style={styles.resumoLinha}>
              <Text>Desconto</Text>
              <Text>-{formatBRL(dados.descontoCentavos)}</Text>
            </View>
            <View style={styles.resumoTotal}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalValor}>{formatBRL(dados.totalCentavos)}</Text>
            </View>
          </View>
        </View>

        {dados.observacoes && (
          <View style={styles.secao}>
            <Text style={styles.secaoTitulo}>Observações</Text>
            <Text>{dados.observacoes}</Text>
          </View>
        )}

        <Text style={styles.rodape}>Gerado pelo Sistema Psete — {formatData(new Date().toISOString())}</Text>
      </Page>
    </Document>
  );
}
