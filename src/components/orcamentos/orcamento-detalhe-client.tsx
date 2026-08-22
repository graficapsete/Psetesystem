"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useRef, useState } from "react";
import {
  ArrowLeft,
  Download,
  Link2,
  MessageCircle,
  Eye,
  Upload,
  Trash2,
  Image as ImageIcon,
  FileText,
  File as FileIcon,
  RefreshCw,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/ui/status-badge";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  useAtualizarStatusOrcamento,
  useConverterEmOrdemProducao,
  useRecalcularOrcamento,
  useOrcamento,
  useUploadOrcamentoArquivo,
  useDeletarOrcamentoArquivo,
  type OrcamentoDetalhe,
  type OrcamentoArquivoDetalhe,
} from "@/hooks/use-orcamentos";
import { formatCentavos, formatPercentual, formatBytes, cn } from "@/lib/utils";
import { decomporItemPersistido, categorizarCustos, calcularContribuicaoCustoFixo } from "@/lib/pricing/engine";
import { ComposicaoCustosChart } from "@/components/orcamentos/composicao-custos-chart";
import { ORCAMENTO_STATUS_LABEL, ORCAMENTO_STATUS_TONE } from "@/lib/orcamento-status";

function IconeArquivo({ mimeType }: { mimeType: string }) {
  if (mimeType.startsWith("image/")) return <ImageIcon className="text-muted-foreground size-4" />;
  if (mimeType === "application/pdf") return <FileText className="text-muted-foreground size-4" />;
  return <FileIcon className="text-muted-foreground size-4" />;
}

function SecaoArquivosOrcamento({
  titulo,
  tipo,
  orcamentoId,
  arquivos,
}: {
  titulo: string;
  tipo: "VISUALIZACAO" | "PRODUCAO";
  orcamentoId: string;
  arquivos: OrcamentoArquivoDetalhe[];
}) {
  const uploadArquivo = useUploadOrcamentoArquivo(orcamentoId);
  const deletarArquivo = useDeletarOrcamentoArquivo(orcamentoId);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function onSelecionarArquivo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      await uploadArquivo.mutateAsync({ file, tipo });
      toast.success("Arquivo enviado");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao enviar arquivo");
    }
  }

  async function excluir(id: string) {
    try {
      await deletarArquivo.mutateAsync(id);
      toast.success("Arquivo removido");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle>{titulo}</CardTitle>
        <Button variant="outline" size="sm" disabled={uploadArquivo.isPending} onClick={() => fileInputRef.current?.click()}>
          <Upload className="size-3.5" />
          {uploadArquivo.isPending ? "Enviando..." : "Anexar arquivo"}
        </Button>
        <input ref={fileInputRef} type="file" className="hidden" onChange={onSelecionarArquivo} />
      </CardHeader>
      <CardContent className="grid gap-2">
        {arquivos.length === 0 && <p className="text-muted-foreground text-sm">Nenhum arquivo enviado ainda.</p>}
        {arquivos.map((arquivo) => (
          <div key={arquivo.id} className="flex items-center justify-between gap-2 rounded-md border p-2 text-sm">
            <div className="flex min-w-0 items-center gap-2">
              <IconeArquivo mimeType={arquivo.mimeType} />
              <div className="min-w-0">
                <div className="truncate font-medium">{arquivo.nomeArquivo}</div>
                <div className="text-muted-foreground text-xs">
                  {formatBytes(arquivo.tamanhoBytes)}
                  {arquivo.enviadoPor && ` · ${arquivo.enviadoPor.nome}`} ·{" "}
                  {new Date(arquivo.criadoEm).toLocaleDateString("pt-BR")}
                </div>
              </div>
            </div>
            <div className="flex shrink-0 gap-1">
              <Button variant="ghost" size="icon" asChild title="Baixar">
                <a href={`/api/orcamentos/${orcamentoId}/arquivos/${arquivo.id}`} target="_blank" rel="noopener noreferrer">
                  <Download className="size-4" />
                </a>
              </Button>
              <Button variant="ghost" size="icon" onClick={() => excluir(arquivo.id)} title="Excluir">
                <Trash2 className="size-4" />
              </Button>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function OrcamentoDetalheClient({
  orcamento: inicial,
  custoFixoMensalCentavos,
}: {
  orcamento: OrcamentoDetalhe;
  custoFixoMensalCentavos: number;
}) {
  const { data: orcamento = inicial } = useOrcamento(inicial.id);
  const atualizarStatus = useAtualizarStatusOrcamento(orcamento.id);
  const converter = useConverterEmOrdemProducao(orcamento.id);
  const recalcular = useRecalcularOrcamento(orcamento.id);
  const router = useRouter();
  const [gerandoLink, setGerandoLink] = useState(false);
  const [gerandoWhatsApp, setGerandoWhatsApp] = useState(false);

  async function gerarLinkPublico() {
    const res = await fetch(`/api/orcamentos/${orcamento.id}/link`, { method: "POST" });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? "Não foi possível gerar o link");
    return `${window.location.origin}/orcamento/${data.token}` as string;
  }

  async function copiarLinkPublico() {
    setGerandoLink(true);
    try {
      const url = await gerarLinkPublico();
      await navigator.clipboard.writeText(url);
      toast.success("Link copiado! Envie para o cliente aprovar online.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao gerar o link");
    } finally {
      setGerandoLink(false);
    }
  }

  async function compartilharWhatsApp() {
    setGerandoWhatsApp(true);
    // Abre a aba de forma síncrona, ainda dentro do gesto de clique do usuário —
    // se abrir só depois do await, o navegador trata como popup não solicitado e bloqueia.
    // Sem "noopener" aqui de propósito: precisamos da referência para navegar a aba
    // depois que o link for gerado (com noopener o retorno de window.open vem null).
    const aba = window.open("", "_blank");
    try {
      const url = await gerarLinkPublico();
      const mensagem = `Olá ${orcamento.cliente.nome}! Segue o orçamento #${orcamento.numero} no valor de ${formatCentavos(orcamento.totalCentavos)} para aprovação: ${url}`;
      const telefoneBruto = orcamento.cliente.celular || orcamento.cliente.telefone || "";
      const digitos = telefoneBruto.replace(/\D/g, "");
      const telefone = digitos ? (digitos.startsWith("55") ? digitos : `55${digitos}`) : "";
      const destino = `https://wa.me/${telefone}?text=${encodeURIComponent(mensagem)}`;
      if (aba) aba.location.href = destino;
      else window.open(destino, "_blank", "noopener,noreferrer");
    } catch (error) {
      aba?.close();
      toast.error(error instanceof Error ? error.message : "Erro ao gerar o link");
    } finally {
      setGerandoWhatsApp(false);
    }
  }

  async function mudarStatus(status: "ENVIADO" | "APROVADO" | "REJEITADO") {
    try {
      await atualizarStatus.mutateAsync(status);
      toast.success("Status atualizado");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  async function converterEmOP() {
    try {
      const op = await converter.mutateAsync();
      toast.success(`Ordem de Produção #${op.numero} criada`);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  async function handleRecalcular() {
    try {
      const { diff } = await recalcular.mutateAsync();
      if (diff.itensAlteradosCount === 0) {
        toast.success("Nenhum custo mudou — orçamento já está atualizado.");
      } else {
        toast.success(
          `${diff.itensAlteradosCount} item(ns) recalculado(s) — total de ${formatCentavos(diff.totalAntesCentavos)} para ${formatCentavos(diff.totalDepoisCentavos)}`,
        );
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  const itensComBreakdown = orcamento.itens.map((item) => ({
    item,
    breakdown: decomporItemPersistido(item, {
      margemLucro: orcamento.margemLucro,
      impostoPercentual: orcamento.impostoPercentual,
    }),
  }));

  const custoDosItensCentavos = orcamento.itens.reduce((soma, i) => soma + i.custoTotalCentavos, 0);
  const custosAdicionaisTotalCentavos = orcamento.custosAdicionais.reduce((soma, c) => soma + c.valorCentavos, 0);
  const custosVisiveisCentavos = orcamento.custosAdicionais
    .filter((c) => !c.diluirNosItens)
    .reduce((soma, c) => soma + c.valorCentavos, 0);
  const custosDiluidosCentavos = custosAdicionaisTotalCentavos - custosVisiveisCentavos;
  const custoTotalOrcamento = custoDosItensCentavos + custosAdicionaisTotalCentavos;
  // Comissão e imposto "reais" incidem sobre o que foi de fato faturado
  // (totalCentavos, já líquido do desconto concedido) — não sobre o subtotal teórico
  // usado para calcular o preço de cada item.
  const comissaoRealCentavos = Math.round(orcamento.totalCentavos * orcamento.comissaoPercentual);
  const impostoRealCentavos = Math.round(orcamento.totalCentavos * orcamento.impostoPercentual);
  const houveDesconto = orcamento.descontoCentavos > 0;

  const comissoesInternasCentavos = orcamento.comissionados
    .filter((c) => c.tipo === "INTERNA")
    .reduce((soma, c) => soma + Math.round(orcamento.totalCentavos * c.percentual), 0);
  const comissoesExternasCentavos = orcamento.comissionados
    .filter((c) => c.tipo === "EXTERNA")
    .reduce((soma, c) => soma + Math.round(orcamento.totalCentavos * c.percentual), 0);
  const horaHomemCentavos = orcamento.custosAdicionais
    .filter((c) => c.tipo === "HORA_HOMEM")
    .reduce((soma, c) => soma + c.valorCentavos, 0);
  const custosDiversosCentavos = orcamento.custosAdicionais
    .filter((c) => c.tipo === "DIVERSO")
    .reduce((soma, c) => soma + c.valorCentavos, 0);
  const tarifaFinanceiraCentavos = Math.round(orcamento.totalCentavos * orcamento.tarifaFinanceiraPercentual);

  const categorizacao = categorizarCustos({
    custoMateriaisCentavos: orcamento.itens.reduce((s, i) => s + i.custoMateriaisCentavos, 0),
    custoConsumiveisCentavos: orcamento.itens.reduce((s, i) => s + i.custoConsumiveisCentavos, 0),
    custoMaoDeObraCentavos: orcamento.itens.reduce((s, i) => s + i.custoMaoDeObraCentavos, 0),
    custoMaquinaCentavos: orcamento.itens.reduce((s, i) => s + i.custoMaquinaCentavos, 0),
    overheadCentavos: itensComBreakdown.reduce((s, { breakdown }) => s + breakdown.overheadCentavos, 0),
    impostoCentavos: impostoRealCentavos,
    comissoesInternasCentavos,
    comissoesExternasCentavos,
    tarifaFinanceiraCentavos,
    horaHomemCentavos,
    custosDiversosCentavos,
    descontoCentavos: orcamento.descontoCentavos,
    totalCentavos: orcamento.totalCentavos,
  });
  const contribuicao = calcularContribuicaoCustoFixo(categorizacao, custoFixoMensalCentavos);
  // Fonte única de verdade para "lucro real": vem da mesma categorização usada no
  // gráfico de composição de custos, já descontando tarifa financeira e terceirizados —
  // evita mostrar dois números de margem diferentes na mesma tela.
  const lucroLiquidoRealCentavos = categorizacao.margemLiquidaCentavos;
  const margemLiquidaRealPercentual =
    orcamento.totalCentavos > 0 ? lucroLiquidoRealCentavos / orcamento.totalCentavos : 0;

  return (
    <div className="grid gap-4">
      <div>
        <Button variant="ghost" size="sm" asChild className="mb-2 -ml-2">
          <Link href="/orcamentos">
            <ArrowLeft className="size-3.5" />
            Voltar
          </Link>
        </Button>
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-semibold">
                Orçamento #{orcamento.numero}
                {orcamento.versao > 1 && ` v${orcamento.versao}`}
              </h1>
              <StatusBadge tone={ORCAMENTO_STATUS_TONE[orcamento.status]}>
                {ORCAMENTO_STATUS_LABEL[orcamento.status]}
              </StatusBadge>
            </div>
            <p className="text-muted-foreground">
              {orcamento.cliente.nome} · Vendedor: {orcamento.vendedor.nome}
              {orcamento.atendente && <> · Atendente: {orcamento.atendente.nome}</>}
            </p>
            {orcamento.linkPublicoToken && (
              <div className="text-muted-foreground mt-1 flex items-center gap-1.5 text-sm">
                <Eye className="size-3.5" />
                {orcamento._count.visualizacoes === 0 ? (
                  <span>O cliente ainda não abriu o link</span>
                ) : (
                  <span>
                    Visualizado {orcamento._count.visualizacoes}{" "}
                    {orcamento._count.visualizacoes === 1 ? "vez" : "vezes"} pelo cliente
                    {orcamento.visualizacoes[0] && (
                      <>
                        {" "}
                        · última{" "}
                        {formatDistanceToNow(new Date(orcamento.visualizacoes[0].visualizadoEm), {
                          locale: ptBR,
                          addSuffix: true,
                        })}
                      </>
                    )}
                  </span>
                )}
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="icon" asChild title="Baixar PDF">
              <a href={`/api/orcamentos/${orcamento.id}/pdf`} target="_blank" rel="noopener noreferrer">
                <Download className="size-4" />
              </a>
            </Button>
            {(orcamento.status === "ENVIADO" || orcamento.status === "APROVADO") && (
              <>
                <Button variant="outline" size="icon" disabled={gerandoLink} onClick={copiarLinkPublico} title="Copiar link para o cliente">
                  <Link2 className="size-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  disabled={gerandoWhatsApp}
                  onClick={compartilharWhatsApp}
                  title="Enviar link por WhatsApp"
                >
                  <MessageCircle className="size-4" />
                </Button>
              </>
            )}
            {orcamento.status !== "CONVERTIDO" && (
              <Button variant="outline" asChild>
                <Link href={`/orcamentos/${orcamento.id}/editar`}>Editar</Link>
              </Button>
            )}
            {orcamento.status === "RASCUNHO" && (
              <Button variant="outline" disabled={recalcular.isPending} onClick={handleRecalcular}>
                <RefreshCw className="size-4" />
                {recalcular.isPending ? "Recalculando..." : "Recalcular com custos atuais"}
              </Button>
            )}
            {orcamento.status === "RASCUNHO" && (
              <Button disabled={atualizarStatus.isPending} onClick={() => mudarStatus("ENVIADO")}>
                Enviar ao cliente
              </Button>
            )}
            {orcamento.status === "ENVIADO" && (
              <>
                <Button
                  variant="outline"
                  disabled={atualizarStatus.isPending}
                  onClick={() => mudarStatus("REJEITADO")}
                >
                  Rejeitar
                </Button>
                <Button disabled={atualizarStatus.isPending} onClick={() => mudarStatus("APROVADO")}>
                  Aprovar
                </Button>
              </>
            )}
            {orcamento.status === "APROVADO" && (
              <Button disabled={converter.isPending} onClick={converterEmOP}>
                {converter.isPending ? "Convertendo..." : "Converter em Ordem de Produção"}
              </Button>
            )}
            {orcamento.ordemProducao && (
              <Badge variant="secondary">OP #{orcamento.ordemProducao.numero}</Badge>
            )}
          </div>
        </div>
      </div>

      {(orcamento.trabalho ||
        orcamento.logistica ||
        orcamento.campanha ||
        orcamento.enderecoEntrega ||
        orcamento.formaPagamentoRef ||
        orcamento.formaPagamento ||
        orcamento.condicoesPagamento ||
        orcamento.tipoFaturamento) && (
        <Card>
          <CardHeader>
            <CardTitle>Dados comerciais</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-3">
            {orcamento.trabalho && (
              <div>
                <div className="text-muted-foreground text-xs">Trabalho</div>
                <div>{orcamento.trabalho}</div>
              </div>
            )}
            {orcamento.logistica && (
              <div>
                <div className="text-muted-foreground text-xs">Logística</div>
                <div>{orcamento.logistica}</div>
              </div>
            )}
            {orcamento.campanha && (
              <div>
                <div className="text-muted-foreground text-xs">Campanha</div>
                <div>{orcamento.campanha}</div>
              </div>
            )}
            {orcamento.enderecoEntrega && (
              <div>
                <div className="text-muted-foreground text-xs">Endereço de entrega</div>
                <div>
                  {orcamento.enderecoEntrega.logradouro}
                  {orcamento.enderecoEntrega.numero ? `, ${orcamento.enderecoEntrega.numero}` : ""} —{" "}
                  {orcamento.enderecoEntrega.cidade}/{orcamento.enderecoEntrega.uf}
                </div>
              </div>
            )}
            {(orcamento.formaPagamentoRef || orcamento.formaPagamento) && (
              <div>
                <div className="text-muted-foreground text-xs">Forma de pagamento</div>
                <div>{orcamento.formaPagamentoRef?.nome ?? orcamento.formaPagamento}</div>
              </div>
            )}
            {orcamento.condicoesPagamento && (
              <div>
                <div className="text-muted-foreground text-xs">Condições de pagamento</div>
                <div>{orcamento.condicoesPagamento}</div>
              </div>
            )}
            {orcamento.tipoFaturamento && (
              <div>
                <div className="text-muted-foreground text-xs">Faturamento</div>
                <div>{orcamento.tipoFaturamento}</div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {orcamento.comissionados.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Comissões / Premiações</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2">
            {orcamento.comissionados.map((c) => (
              <div key={c.id} className="flex items-center justify-between text-sm">
                <span>
                  {c.funcionario?.nome ?? c.nomeExterno}{" "}
                  <span className="text-muted-foreground">({c.tipo === "INTERNA" ? "Interno" : "Externo"})</span>
                </span>
                <span className="font-medium">{formatPercentual(c.percentual)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Itens</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Descrição</TableHead>
                <TableHead>Quantidade</TableHead>
                <TableHead>Custo</TableHead>
                <TableHead>Preço unitário</TableHead>
                <TableHead>Preço total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orcamento.itens.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.descricao}</TableCell>
                  <TableCell>
                    {item.quantidade}
                    {item.areaM2 ? ` (${item.areaM2.toFixed(2)} m²)` : ""}
                  </TableCell>
                  <TableCell>{formatCentavos(item.custoTotalCentavos)}</TableCell>
                  <TableCell>{formatCentavos(item.precoUnitarioCentavos)}</TableCell>
                  <TableCell>{formatCentavos(item.precoTotalCentavos)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <div className="mt-4 ml-auto grid max-w-xs gap-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">
                Subtotal (itens{custosDiluidosCentavos > 0 ? ", já com custos diluídos" : ""})
              </span>
              <span>{formatCentavos(orcamento.subtotalCentavos)}</span>
            </div>
            {custosVisiveisCentavos > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Custos adicionais (no orçamento)</span>
                <span>{formatCentavos(custosVisiveisCentavos)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Desconto</span>
              <span>-{formatCentavos(orcamento.descontoCentavos)}</span>
            </div>
            <Separator />
            <div className="flex justify-between text-lg font-semibold">
              <span>Total</span>
              <span>{formatCentavos(orcamento.totalCentavos)}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Detalhamento de custos por item</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Descrição</TableHead>
                <TableHead>Materiais</TableHead>
                <TableHead>Consumíveis</TableHead>
                <TableHead>Mão de obra</TableHead>
                <TableHead>Máquina</TableHead>
                <TableHead>Overhead</TableHead>
                <TableHead>Custo total</TableHead>
                <TableHead>Lucro</TableHead>
                <TableHead>Imposto</TableHead>
                <TableHead>Comissão</TableHead>
                <TableHead>Preço final</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {itensComBreakdown.map(({ item, breakdown }) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.descricao}</TableCell>
                  <TableCell>{formatCentavos(item.custoMateriaisCentavos)}</TableCell>
                  <TableCell>{formatCentavos(item.custoConsumiveisCentavos)}</TableCell>
                  <TableCell>{formatCentavos(item.custoMaoDeObraCentavos)}</TableCell>
                  <TableCell>{formatCentavos(item.custoMaquinaCentavos)}</TableCell>
                  <TableCell>{formatCentavos(breakdown.overheadCentavos)}</TableCell>
                  <TableCell className="font-medium">{formatCentavos(item.custoTotalCentavos)}</TableCell>
                  <TableCell>{formatCentavos(breakdown.lucroCentavos)}</TableCell>
                  <TableCell>{formatCentavos(breakdown.impostoCentavos)}</TableCell>
                  <TableCell>{formatCentavos(breakdown.comissaoCentavos)}</TableCell>
                  <TableCell className="font-medium">{formatCentavos(item.precoTotalCentavos)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Precificação e margem</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid grid-cols-4 gap-3 text-sm">
            <div>
              <div className="text-muted-foreground text-xs">Margem planejada</div>
              <div className="font-medium">{formatPercentual(orcamento.margemLucro)}</div>
            </div>
            <div>
              <div className="text-muted-foreground text-xs">Imposto</div>
              <div className="font-medium">{formatPercentual(orcamento.impostoPercentual)}</div>
            </div>
            <div>
              <div className="text-muted-foreground text-xs">Comissão</div>
              <div className="font-medium">{formatPercentual(orcamento.comissaoPercentual)}</div>
            </div>
            <div>
              <div className="text-muted-foreground text-xs">Overhead</div>
              <div className="font-medium">{formatPercentual(orcamento.overheadPercentual)}</div>
            </div>
          </div>

          <Separator />

          <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-4">
            <div className="flex justify-between sm:block">
              <span className="text-muted-foreground">Custo total (itens + adicionais)</span>
              <span className="sm:block sm:font-medium">{formatCentavos(custoTotalOrcamento)}</span>
            </div>
            <div className="flex justify-between sm:block">
              <span className="text-muted-foreground">Comissão (R$)</span>
              <span className="sm:block sm:font-medium">{formatCentavos(comissaoRealCentavos)}</span>
            </div>
            <div className="flex justify-between sm:block">
              <span className="text-muted-foreground">Imposto (R$)</span>
              <span className="sm:block sm:font-medium">{formatCentavos(impostoRealCentavos)}</span>
            </div>
            <div className="flex justify-between sm:block">
              <span className="text-muted-foreground">Faturamento (após desconto)</span>
              <span className="sm:block sm:font-medium">{formatCentavos(orcamento.totalCentavos)}</span>
            </div>
          </div>

          <div
            className={cn(
              "flex items-center justify-between rounded-md border p-4",
              lucroLiquidoRealCentavos < 0
                ? "border-destructive/30 bg-destructive/5"
                : houveDesconto
                  ? "border-amber-500/30 bg-amber-500/5"
                  : "bg-muted/40",
            )}
          >
            <div>
              <div className="text-sm font-medium">Margem líquida real final</div>
              <div className="text-muted-foreground text-xs">
                Lucro após custo, imposto e comissão{houveDesconto && " — já refletindo o desconto concedido"}
              </div>
            </div>
            <div className="text-right">
              <div className={cn("text-lg font-semibold", lucroLiquidoRealCentavos < 0 && "text-destructive")}>
                {formatCentavos(lucroLiquidoRealCentavos)}
              </div>
              <div className="text-sm">{formatPercentual(margemLiquidaRealPercentual)}</div>
            </div>
          </div>

          {houveDesconto && Math.abs(margemLiquidaRealPercentual - orcamento.margemLucro) > 0.001 && (
            <p className="text-muted-foreground text-xs">
              O desconto de {formatCentavos(orcamento.descontoCentavos)} reduziu a margem planejada de{" "}
              {formatPercentual(orcamento.margemLucro)} para {formatPercentual(margemLiquidaRealPercentual)} de
              margem real.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Composição de custos</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3">
          <ComposicaoCustosChart categorizacao={categorizacao} totalCentavos={orcamento.totalCentavos} />
          {custoFixoMensalCentavos > 0 && (
            <p className="text-muted-foreground text-xs">
              Esse trabalho contribui com {formatCentavos(contribuicao.contribuicaoCentavos)} (
              {(contribuicao.percentualDoMensal * 100).toFixed(2)}% do seu custo fixo mensal de{" "}
              {formatCentavos(custoFixoMensalCentavos)}) para pagar os custos fixos da empresa.
            </p>
          )}
        </CardContent>
      </Card>

      {orcamento.custosAdicionais.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Custos diversos e hora homem</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2">
            {orcamento.custosAdicionais.map((c) => (
              <div key={c.id} className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2">
                  {c.descricao}{" "}
                  {c.tipo === "HORA_HOMEM" && c.horas != null && c.valorHoraCentavos != null && (
                    <span className="text-muted-foreground">
                      ({c.horas}h × {formatCentavos(c.valorHoraCentavos)})
                    </span>
                  )}
                  {c.diluirNosItens && (
                    <Badge variant="outline" className="text-xs font-normal">
                      Diluído nos itens
                    </Badge>
                  )}
                </span>
                <span className="font-medium">{formatCentavos(c.valorCentavos)}</span>
              </div>
            ))}
            <div className="flex justify-between border-t pt-2 text-sm font-medium">
              <span>Total</span>
              <span>{formatCentavos(custosAdicionaisTotalCentavos)}</span>
            </div>
          </CardContent>
        </Card>
      )}

      {(orcamento.observacoes || orcamento.observacoesProducao || orcamento.observacoesFinanceiro) && (
        <Card>
          <CardHeader>
            <CardTitle>Observações</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            {orcamento.observacoes && (
              <div>
                <div className="text-muted-foreground mb-1 text-xs font-medium">Para o cliente</div>
                <p className="text-sm">{orcamento.observacoes}</p>
              </div>
            )}
            {orcamento.observacoesProducao && (
              <div>
                <div className="text-muted-foreground mb-1 text-xs font-medium">Para a produção</div>
                <p className="text-sm">{orcamento.observacoesProducao}</p>
              </div>
            )}
            {orcamento.observacoesFinanceiro && (
              <div>
                <div className="text-muted-foreground mb-1 text-xs font-medium">Para o financeiro</div>
                <p className="text-sm">{orcamento.observacoesFinanceiro}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <SecaoArquivosOrcamento
        titulo="Imagens de visualização"
        tipo="VISUALIZACAO"
        orcamentoId={orcamento.id}
        arquivos={orcamento.arquivos.filter((a) => a.tipo === "VISUALIZACAO")}
      />

      <SecaoArquivosOrcamento
        titulo="Arquivos de produção"
        tipo="PRODUCAO"
        orcamentoId={orcamento.id}
        arquivos={orcamento.arquivos.filter((a) => a.tipo === "PRODUCAO")}
      />
    </div>
  );
}
