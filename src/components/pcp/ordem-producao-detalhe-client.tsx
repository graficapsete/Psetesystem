"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  ArrowLeft,
  Play,
  Pause,
  Check,
  RotateCcw,
  Plus,
  Upload,
  Download,
  Trash2,
  FileText,
  Image as ImageIcon,
  File as FileIcon,
  X,
  Layers,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatCentavos, formatMinutos, formatBytes, formatPercentual, cn } from "@/lib/utils";
import {
  useOrdemProducao,
  useCriarEtapa,
  useIniciarEtapa,
  usePararEtapa,
  useConcluirEtapa,
  useReabrirEtapa,
  useAtribuirResponsavel,
  useRemoverResponsavel,
  useUploadArquivoArte,
  useDeletarArquivoArte,
  type OrdemProducaoDetalhe,
  type EtapaItem,
  type ArquivoArteItem,
} from "@/hooks/use-ordem-producao";
import { useConsumoProducao, useRegistrarConsumoProducao, useMargemRealizada } from "@/hooks/use-pcp";

const PRIORIDADE_LABEL: Record<string, string> = {
  BAIXA: "Baixa",
  NORMAL: "Normal",
  ALTA: "Alta",
  URGENTE: "Urgente",
};

const PRIORIDADE_VARIANT: Record<string, "default" | "outline" | "secondary" | "destructive"> = {
  BAIXA: "outline",
  NORMAL: "secondary",
  ALTA: "default",
  URGENTE: "destructive",
};

function useTick(intervalMs: number) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
}

function tempoRealMinutos(etapa: EtapaItem): number {
  const agora = Date.now();
  return etapa.apontamentos.reduce((total, a) => {
    const inicio = new Date(a.inicio).getTime();
    const fim = a.fim ? new Date(a.fim).getTime() : agora;
    return total + Math.max(0, fim - inicio) / 60000;
  }, 0);
}

function IconeArquivo({ mimeType }: { mimeType: string }) {
  if (mimeType.startsWith("image/")) return <ImageIcon className="text-muted-foreground size-4" />;
  if (mimeType === "application/pdf") return <FileText className="text-muted-foreground size-4" />;
  return <FileIcon className="text-muted-foreground size-4" />;
}

/** Trilha visual com todas as colunas do quadro PCP, destacando em qual delas a OS está agora. */
function EtapaStepper({ colunas, colunaAtualId }: { colunas: OrdemProducaoDetalhe["colunas"]; colunaAtualId: string }) {
  const ordenadas = [...colunas].sort((a, b) => a.ordem - b.ordem);
  const indiceAtual = ordenadas.findIndex((c) => c.id === colunaAtualId);

  return (
    <div className="flex items-center overflow-x-auto pb-1">
      {ordenadas.map((coluna, i) => {
        const concluida = indiceAtual >= 0 && i < indiceAtual;
        const atual = coluna.id === colunaAtualId;
        return (
          <div key={coluna.id} className="flex shrink-0 items-center">
            <div
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors",
                atual && "bg-primary text-primary-foreground border-primary shadow-sm",
                concluida && !atual && "bg-muted text-muted-foreground border-transparent",
                !concluida && !atual && "text-muted-foreground border-dashed",
              )}
            >
              {coluna.nome}
            </div>
            {i < ordenadas.length - 1 && (
              <div className={cn("mx-1 h-px w-6 shrink-0", concluida ? "bg-muted-foreground/40" : "bg-border")} />
            )}
          </div>
        );
      })}
    </div>
  );
}

export function OrdemProducaoDetalheClient({
  ordem: inicial,
  funcionarios,
  insumos,
}: {
  ordem: OrdemProducaoDetalhe;
  funcionarios: { id: string; nome: string }[];
  insumos: { id: string; nome: string; unidadeMedida: string }[];
}) {
  const { data: ordem = inicial } = useOrdemProducao(inicial.id, inicial);
  useTick(30000);

  const criarEtapa = useCriarEtapa(ordem.id);
  const iniciarEtapa = useIniciarEtapa(ordem.id);
  const pararEtapa = usePararEtapa(ordem.id);
  const concluirEtapa = useConcluirEtapa(ordem.id);
  const reabrirEtapa = useReabrirEtapa(ordem.id);
  const atribuirResponsavel = useAtribuirResponsavel(ordem.id);
  const removerResponsavel = useRemoverResponsavel(ordem.id);
  const uploadArquivo = useUploadArquivoArte(ordem.id);
  const deletarArquivo = useDeletarArquivoArte(ordem.id);
  const { data: consumo = [] } = useConsumoProducao(ordem.id);
  const registrarConsumo = useRegistrarConsumoProducao(ordem.id);
  const { data: margem } = useMargemRealizada(ordem.id);

  const [novaEtapaDescricao, setNovaEtapaDescricao] = useState("");
  const [novaEtapaTempo, setNovaEtapaTempo] = useState("");
  const [consumoInsumoId, setConsumoInsumoId] = useState("");
  const [consumoQuantidade, setConsumoQuantidade] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const idsResponsaveis = new Set(ordem.responsaveis.map((r) => r.funcionario.id));
  const funcionariosDisponiveis = funcionarios.filter((f) => !idsResponsaveis.has(f.id));

  async function adicionarEtapa() {
    if (!novaEtapaDescricao.trim()) return;
    try {
      await criarEtapa.mutateAsync({
        descricao: novaEtapaDescricao.trim(),
        tempoPlanejadoMinutos: novaEtapaTempo ? Number(novaEtapaTempo) : null,
      });
      setNovaEtapaDescricao("");
      setNovaEtapaTempo("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  async function acaoEtapa(acao: "iniciar" | "parar" | "concluir" | "reabrir", etapaId: string) {
    try {
      if (acao === "iniciar") await iniciarEtapa.mutateAsync(etapaId);
      if (acao === "parar") await pararEtapa.mutateAsync(etapaId);
      if (acao === "concluir") await concluirEtapa.mutateAsync(etapaId);
      if (acao === "reabrir") await reabrirEtapa.mutateAsync(etapaId);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  async function onSelecionarArquivo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      await uploadArquivo.mutateAsync(file);
      toast.success("Arquivo enviado");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao enviar arquivo");
    }
  }

  async function adicionarConsumo() {
    if (!consumoInsumoId || !consumoQuantidade || Number(consumoQuantidade) <= 0) return;
    try {
      await registrarConsumo.mutateAsync({ insumoId: consumoInsumoId, quantidade: Number(consumoQuantidade) });
      setConsumoInsumoId("");
      setConsumoQuantidade("");
      toast.success("Consumo registrado");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  async function excluirArquivo(id: string) {
    try {
      await deletarArquivo.mutateAsync(id);
      toast.success("Arquivo removido");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  return (
    <div className="grid gap-4">
      <div>
        <Button variant="ghost" size="sm" asChild className="mb-2 -ml-2">
          <Link href="/pcp/ordens">
            <ArrowLeft className="size-3.5" />
            Voltar para OS
          </Link>
        </Button>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-semibold">Ordem de Produção #{ordem.numero}</h1>
              <Badge variant={PRIORIDADE_VARIANT[ordem.prioridade]}>{PRIORIDADE_LABEL[ordem.prioridade]}</Badge>
              {ordem.concluidoEm && <Badge variant="secondary">Concluída</Badge>}
            </div>
            <p className="text-muted-foreground">
              {ordem.orcamento.cliente.nome} · Orçamento #{ordem.orcamento.numero} ·{" "}
              {formatCentavos(ordem.orcamento.totalCentavos)}
              {ordem.orcamento.formaPagamento && <> · {ordem.orcamento.formaPagamento}</>}
              {ordem.prazoEntrega && (
                <> · Prazo {new Date(ordem.prazoEntrega).toLocaleDateString("pt-BR")}</>
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" asChild title="Sem valores — para acompanhar a produção">
              <a href={`/api/pcp/ordens/${ordem.id}/pdf?comValores=0`} target="_blank" rel="noopener noreferrer">
                <Download className="size-3.5" />
                OS técnica
              </a>
            </Button>
            <Button
              variant="outline"
              size="sm"
              asChild
              title="Com valores — comprovante do pedido para o cliente"
            >
              <a href={`/api/pcp/ordens/${ordem.id}/pdf?comValores=1`} target="_blank" rel="noopener noreferrer">
                <Download className="size-3.5" />
                OS completa
              </a>
            </Button>
            {ordem.materiaisBobina.length > 0 && (
              <Button variant="outline" size="sm" asChild>
                <Link href={`/pcp/bobinas?material=${ordem.materiaisBobina[0].id}`}>
                  <Layers className="size-3.5" />
                  Otimizar mídias
                </Link>
              </Button>
            )}
          </div>
        </div>
      </div>

      <EtapaStepper colunas={ordem.colunas} colunaAtualId={ordem.colunaId} />

      <Card>
        <CardHeader>
          <CardTitle>Itens do orçamento</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-1">
          {ordem.orcamento.itens.map((item) => (
            <div key={item.id} className="flex justify-between text-sm">
              <span>{item.descricao}</span>
              <span className="text-muted-foreground">Qtd. {item.quantidade}</span>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Responsáveis</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-2">
          {ordem.responsaveis.map((r) => (
            <Badge key={r.funcionario.id} variant="secondary" className="gap-1 pr-1">
              {r.funcionario.nome}
              <button
                type="button"
                className="hover:bg-muted-foreground/20 rounded-full p-0.5"
                onClick={() => removerResponsavel.mutate(r.funcionario.id)}
                title="Remover"
              >
                <X className="size-3" />
              </button>
            </Badge>
          ))}
          {funcionariosDisponiveis.length > 0 && (
            <Select onValueChange={(id) => atribuirResponsavel.mutate(id)} value="">
              <SelectTrigger size="sm" className="w-44">
                <SelectValue placeholder="+ Adicionar responsável" />
              </SelectTrigger>
              <SelectContent>
                {funcionariosDisponiveis.map((f) => (
                  <SelectItem key={f.id} value={f.id}>
                    {f.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Etapas de produção</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3">
          {ordem.etapas.length === 0 && (
            <p className="text-muted-foreground text-sm">Nenhuma etapa cadastrada ainda.</p>
          )}
          {ordem.etapas.map((etapa) => {
            const emAndamento = etapa.apontamentos.some((a) => !a.fim);
            const minutosReais = tempoRealMinutos(etapa);
            return (
              <div key={etapa.id} className="grid gap-1.5 rounded-md border p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={etapa.concluida ? "text-muted-foreground line-through" : "font-medium"}>
                      {etapa.descricao}
                    </span>
                    {etapa.concluida && (
                      <Badge variant="secondary">
                        <Check className="size-3" />
                        Concluída
                      </Badge>
                    )}
                    {!etapa.concluida && emAndamento && <Badge>Em andamento</Badge>}
                  </div>
                  <div className="flex gap-1.5">
                    {!etapa.concluida && !emAndamento && (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={iniciarEtapa.isPending}
                        onClick={() => acaoEtapa("iniciar", etapa.id)}
                      >
                        <Play className="size-3.5" />
                        Iniciar
                      </Button>
                    )}
                    {!etapa.concluida && emAndamento && (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={pararEtapa.isPending}
                        onClick={() => acaoEtapa("parar", etapa.id)}
                      >
                        <Pause className="size-3.5" />
                        Pausar
                      </Button>
                    )}
                    {!etapa.concluida && (
                      <Button
                        size="sm"
                        disabled={concluirEtapa.isPending}
                        onClick={() => acaoEtapa("concluir", etapa.id)}
                      >
                        <Check className="size-3.5" />
                        Concluir
                      </Button>
                    )}
                    {etapa.concluida && (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={reabrirEtapa.isPending}
                        onClick={() => acaoEtapa("reabrir", etapa.id)}
                      >
                        <RotateCcw className="size-3.5" />
                        Reabrir
                      </Button>
                    )}
                  </div>
                </div>
                <div className="text-muted-foreground flex gap-3 text-xs">
                  <span>
                    Planejado: {etapa.tempoPlanejadoMinutos != null ? formatMinutos(etapa.tempoPlanejadoMinutos) : "—"}
                  </span>
                  <span
                    className={
                      etapa.tempoPlanejadoMinutos != null && minutosReais > etapa.tempoPlanejadoMinutos
                        ? "text-destructive font-medium"
                        : ""
                    }
                  >
                    Real: {minutosReais > 0 ? formatMinutos(minutosReais) : "—"}
                  </span>
                </div>
              </div>
            );
          })}

          <div className="mt-2 flex flex-wrap items-end gap-2 border-t pt-3">
            <div className="grid flex-1 gap-1">
              <label className="text-xs font-medium">Nova etapa</label>
              <Input
                placeholder="Ex.: Impressão, Acabamento..."
                value={novaEtapaDescricao}
                onChange={(e) => setNovaEtapaDescricao(e.target.value)}
              />
            </div>
            <div className="grid w-32 gap-1">
              <label className="text-xs font-medium">Tempo (min)</label>
              <Input
                type="number"
                min="0"
                value={novaEtapaTempo}
                onChange={(e) => setNovaEtapaTempo(e.target.value)}
              />
            </div>
            <Button disabled={criarEtapa.isPending || !novaEtapaDescricao.trim()} onClick={adicionarEtapa}>
              <Plus className="size-4" />
              Adicionar
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Consumo real de materiais</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3">
          {margem && (
            <div className="grid grid-cols-2 gap-3 rounded-md border p-3 sm:grid-cols-4">
              <div>
                <div className="text-muted-foreground text-xs">Custo planejado</div>
                <div className="font-medium">{formatCentavos(margem.custoTotalPlanejadoCentavos)}</div>
              </div>
              <div>
                <div className="text-muted-foreground text-xs">Custo real</div>
                <div
                  className={
                    margem.custoTotalRealCentavos > margem.custoTotalPlanejadoCentavos
                      ? "text-destructive font-medium"
                      : "font-medium"
                  }
                >
                  {formatCentavos(margem.custoTotalRealCentavos)}
                </div>
              </div>
              <div>
                <div className="text-muted-foreground text-xs">Margem planejada</div>
                <div className="font-medium">{formatPercentual(margem.margemPlanejadaPercentual)}</div>
              </div>
              <div>
                <div className="text-muted-foreground text-xs">Margem real</div>
                <div
                  className={
                    margem.margemRealPercentual < margem.margemPlanejadaPercentual
                      ? "text-destructive font-medium"
                      : "text-primary font-medium"
                  }
                >
                  {formatPercentual(margem.margemRealPercentual)}
                </div>
              </div>
            </div>
          )}
          {!margem && (
            <p className="text-muted-foreground text-sm">
              Registre o consumo real de materiais abaixo para ver a margem realizada desta ordem.
            </p>
          )}

          {consumo.length === 0 && (
            <p className="text-muted-foreground text-sm">Nenhum consumo registrado ainda.</p>
          )}
          {consumo.map((c) => (
            <div key={c.id} className="flex justify-between text-sm">
              <span>{c.insumo.nome}</span>
              <span className="text-muted-foreground">
                {c.quantidade} {c.insumo.unidadeMedida} · {formatCentavos(c.quantidade * c.insumo.custoUnitarioCentavos)}
              </span>
            </div>
          ))}

          <div className="mt-1 flex flex-wrap items-end gap-2 border-t pt-3">
            <div className="grid flex-1 gap-1">
              <label className="text-xs font-medium">Material</label>
              <Select value={consumoInsumoId} onValueChange={setConsumoInsumoId}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Selecione o material" />
                </SelectTrigger>
                <SelectContent>
                  {insumos.map((i) => (
                    <SelectItem key={i.id} value={i.id}>
                      {i.nome} ({i.unidadeMedida})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid w-32 gap-1">
              <label className="text-xs font-medium">Quantidade</label>
              <Input
                type="number"
                min="0"
                step="0.001"
                value={consumoQuantidade}
                onChange={(e) => setConsumoQuantidade(e.target.value)}
              />
            </div>
            <Button
              disabled={registrarConsumo.isPending || !consumoInsumoId || !consumoQuantidade}
              onClick={adicionarConsumo}
            >
              <Plus className="size-4" />
              Registrar
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Arquivos de arte</CardTitle>
            <Button variant="outline" size="sm" disabled={uploadArquivo.isPending} onClick={() => fileInputRef.current?.click()}>
              <Upload className="size-3.5" />
              {uploadArquivo.isPending ? "Enviando..." : "Enviar arquivo"}
            </Button>
            <input ref={fileInputRef} type="file" className="hidden" onChange={onSelecionarArquivo} />
          </div>
        </CardHeader>
        <CardContent className="grid gap-2">
          {ordem.arquivos.length === 0 && (
            <p className="text-muted-foreground text-sm">Nenhum arquivo enviado ainda.</p>
          )}
          {ordem.arquivos.map((arquivo: ArquivoArteItem) => (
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
                  <a href={`/api/pcp/ordens/${ordem.id}/arquivos/${arquivo.id}`} target="_blank" rel="noopener noreferrer">
                    <Download className="size-4" />
                  </a>
                </Button>
                <Button variant="ghost" size="icon" onClick={() => excluirArquivo(arquivo.id)} title="Excluir">
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
