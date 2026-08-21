"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  Plus,
  Eye,
  FileText,
  ThumbsUp,
  ThumbsDown,
  CalendarPlus,
  LayoutGrid,
  List as ListIcon,
  Download,
  Link2,
  CopyPlus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { SearchInput } from "@/components/ui/search-input";
import { EmptyState } from "@/components/ui/empty-state";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { KanbanBoard } from "@/components/kanban/kanban-board";
import type { KanbanCardData, KanbanColumnData } from "@/components/kanban/types";
import {
  useOrcamentos,
  useAtualizarStatusOrcamento,
  useAtualizarStatusOrcamentoGenerico,
  useAtualizarClassificacaoOrcamento,
  useCriarEventoOrcamento,
  useVersionarOrcamento,
  type OrcamentoListItem,
} from "@/hooks/use-orcamentos";
import { orcamentoEventoSchema, TIPOS_EVENTO_ORCAMENTO, type OrcamentoEventoInput } from "@/lib/validators/orcamento.schema";
import { formatCentavos, cn } from "@/lib/utils";
import { ORCAMENTO_STATUS_LABEL as STATUS_LABEL, ORCAMENTO_STATUS_TONE as STATUS_TONE } from "@/lib/orcamento-status";
import { CLASSIFICACAO_LABEL, TIPO_EVENTO_LABEL } from "@/lib/orcamento-classificacao";

const PILL_ORDEM = ["APENAS_COTACAO", "FRIO", "MORNO", "PREVISAO_FECHAMENTO_RAPIDO", "QUENTE", "SEM_CLASSIFICACAO"] as const;

const CLASSIFICACAO_DOT: Record<string, string> = {
  SEM_CLASSIFICACAO: "bg-muted-foreground",
  APENAS_COTACAO: "bg-blue-500",
  FRIO: "bg-sky-500",
  MORNO: "bg-amber-500",
  QUENTE: "bg-red-500",
  PREVISAO_FECHAMENTO_RAPIDO: "bg-fuchsia-500",
};

const AVATAR_PALETTE = [
  "bg-blue-500",
  "bg-emerald-500",
  "bg-amber-500",
  "bg-rose-500",
  "bg-violet-500",
  "bg-cyan-500",
  "bg-orange-500",
  "bg-pink-500",
];

function corAvatar(nome: string): string {
  let hash = 0;
  for (let i = 0; i < nome.length; i++) hash = (hash * 31 + nome.charCodeAt(i)) >>> 0;
  return AVATAR_PALETTE[hash % AVATAR_PALETTE.length];
}

function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/);
  return ((partes[0]?.[0] ?? "") + (partes[1]?.[0] ?? "")).toUpperCase();
}

function formatarData(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR") + " " + new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

function diasRestantes(criadoEm: string, validadeDias: number): number {
  const venceEm = new Date(criadoEm);
  venceEm.setDate(venceEm.getDate() + validadeDias);
  return Math.ceil((venceEm.getTime() - Date.now()) / 86400000);
}

export function OrcamentosClient({ initialData }: { initialData: OrcamentoListItem[] }) {
  const { data: orcamentos = initialData } = useOrcamentos();
  const [busca, setBusca] = useState("");
  const [status, setStatus] = useState("TODOS");
  const [vendedorId, setVendedorId] = useState("TODOS");
  const [classificacao, setClassificacao] = useState("TODOS");
  const [visualizacao, setVisualizacao] = useState<"lista" | "funil">("lista");

  const vendedores = useMemo(() => {
    const mapa = new Map<string, string>();
    for (const o of orcamentos) mapa.set(o.vendedor.id, o.vendedor.nome);
    return Array.from(mapa.entries())
      .map(([id, nome]) => ({ id, nome }))
      .sort((a, b) => a.nome.localeCompare(b.nome));
  }, [orcamentos]);

  const baseFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return orcamentos.filter((o) => {
      if (status !== "TODOS" && o.status !== status) return false;
      if (vendedorId !== "TODOS" && o.vendedor.id !== vendedorId) return false;
      if (!termo) return true;
      return (
        o.cliente.nome.toLowerCase().includes(termo) ||
        o.vendedor.nome.toLowerCase().includes(termo) ||
        `#${o.numero}`.includes(termo)
      );
    });
  }, [orcamentos, busca, status, vendedorId]);

  const contagemClassificacao = useMemo(() => {
    const contagem: Record<string, number> = {};
    for (const o of baseFiltrados) contagem[o.classificacao] = (contagem[o.classificacao] ?? 0) + 1;
    return contagem;
  }, [baseFiltrados]);

  const filtrados = useMemo(() => {
    if (classificacao === "TODOS") return baseFiltrados;
    return baseFiltrados.filter((o) => o.classificacao === classificacao);
  }, [baseFiltrados, classificacao]);

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Acompanhamento de Orçamentos</h1>
          <p className="text-muted-foreground">Funil comercial, separado por vendedor, com visualização e histórico de contato</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="bg-muted flex shrink-0 items-center gap-0.5 rounded-lg p-0.5">
            <Button
              type="button"
              variant={visualizacao === "lista" ? "default" : "ghost"}
              size="sm"
              className="h-7 px-2.5"
              onClick={() => setVisualizacao("lista")}
            >
              <ListIcon className="size-3.5" />
              Lista
            </Button>
            <Button
              type="button"
              variant={visualizacao === "funil" ? "default" : "ghost"}
              size="sm"
              className="h-7 px-2.5"
              onClick={() => setVisualizacao("funil")}
            >
              <LayoutGrid className="size-3.5" />
              Funil
            </Button>
          </div>
          <Button asChild>
            <Link href="/orcamentos/novo">
              <Plus className="size-4" />
              Novo orçamento
            </Link>
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-muted-foreground text-xs font-medium">Classificação:</span>
        <Button
          type="button"
          size="sm"
          variant={classificacao === "TODOS" ? "default" : "outline"}
          className="h-7 rounded-full px-3 text-xs"
          onClick={() => setClassificacao("TODOS")}
        >
          Todos <span className="opacity-70">{baseFiltrados.length}</span>
        </Button>
        {PILL_ORDEM.map((c) => (
          <Button
            key={c}
            type="button"
            size="sm"
            variant={classificacao === c ? "default" : "outline"}
            className="h-7 rounded-full px-3 text-xs"
            onClick={() => setClassificacao(c)}
          >
            <span className={cn("size-1.5 rounded-full", CLASSIFICACAO_DOT[c])} />
            {CLASSIFICACAO_LABEL[c]} <span className="opacity-70">{contagemClassificacao[c] ?? 0}</span>
          </Button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <SearchInput value={busca} onChange={setBusca} placeholder="Buscar por número, cliente ou vendedor..." className="max-w-sm" />
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="TODOS">Todos os status</SelectItem>
            {Object.entries(STATUS_LABEL).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {vendedores.length > 1 && (
          <Select value={vendedorId} onValueChange={setVendedorId}>
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="TODOS">Todos os vendedores</SelectItem>
              {vendedores.map((v) => (
                <SelectItem key={v.id} value={v.id}>
                  {v.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        {(busca || status !== "TODOS" || vendedorId !== "TODOS" || classificacao !== "TODOS") && (
          <span className="text-muted-foreground text-sm">
            {filtrados.length} de {orcamentos.length}
          </span>
        )}
      </div>

      {filtrados.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={orcamentos.length === 0 ? "Nenhum orçamento ainda" : "Nenhum orçamento encontrado"}
          description={
            orcamentos.length === 0
              ? "Crie o primeiro orçamento para começar a gerar propostas comerciais."
              : "Ajuste a busca ou os filtros para ver outros resultados."
          }
          action={
            orcamentos.length === 0 ? (
              <Button asChild size="sm">
                <Link href="/orcamentos/novo">
                  <Plus className="size-3.5" />
                  Novo orçamento
                </Link>
              </Button>
            ) : undefined
          }
        />
      ) : visualizacao === "funil" ? (
        <OrcamentosFunil orcamentos={filtrados} />
      ) : (
        <div className="grid gap-2">
          {filtrados.map((o) => (
            <OrcamentoRow key={o.id} orcamento={o} />
          ))}
        </div>
      )}
    </div>
  );
}

function OrcamentoRow({ orcamento: o }: { orcamento: OrcamentoListItem }) {
  const router = useRouter();
  const atualizarStatus = useAtualizarStatusOrcamento(o.id);
  const atualizarClassificacao = useAtualizarClassificacaoOrcamento(o.id);
  const versionar = useVersionarOrcamento();
  const [gerandoLink, setGerandoLink] = useState(false);

  const resumoItem = o.itens[0]?.produtoTemplate?.nome ?? o.itens[0]?.descricao ?? "—";
  const dias = diasRestantes(o.criadoEm, o.validadeDias);
  const vencido = dias < 0;
  const ultimaVisualizacao = o.visualizacoes[0];
  const ultimoEvento = o.eventos[0];

  async function mudarStatus(status: "APROVADO" | "REJEITADO") {
    try {
      await atualizarStatus.mutateAsync(status);
      toast.success(status === "APROVADO" ? "Orçamento aprovado" : "Orçamento rejeitado");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  async function mudarClassificacao(valor: string) {
    try {
      await atualizarClassificacao.mutateAsync(valor);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  async function copiarLink() {
    setGerandoLink(true);
    try {
      const res = await fetch(`/api/orcamentos/${o.id}/link`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Não foi possível gerar o link");
      await navigator.clipboard.writeText(`${window.location.origin}/orcamento/${data.token}`);
      toast.success("Link copiado! Envie para o cliente aprovar online.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao gerar o link");
    } finally {
      setGerandoLink(false);
    }
  }

  async function versionarOrcamento() {
    try {
      const nova = await versionar.mutateAsync(o.id);
      toast.success(`Versão v${nova.versao} criada — orçamento #${nova.numero}`);
      router.push(`/orcamentos/${nova.id}/editar`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  return (
    <Card
      className="flex-col gap-3 px-4 py-3 transition-shadow hover:shadow-md cursor-pointer md:grid md:grid-cols-[auto_1.4fr_1.1fr_1fr_1.3fr_auto] md:items-center md:gap-4"
      onClick={() => router.push(`/orcamentos/${o.id}`)}
    >
      <div className="flex shrink-0 items-center gap-3">
        <Avatar>
          <AvatarFallback className={cn("text-white", corAvatar(o.vendedor.nome))}>{iniciais(o.vendedor.nome)}</AvatarFallback>
        </Avatar>
        <div onClick={(e) => e.stopPropagation()}>
          <div className="font-heading text-lg leading-none font-bold tabular-nums">#{o.numero}</div>
          <StatusBadge tone={STATUS_TONE[o.status]} className="mt-1">
            {STATUS_LABEL[o.status]}
          </StatusBadge>
          <Select value={o.classificacao} onValueChange={mudarClassificacao}>
            <SelectTrigger size="sm" className="mt-1 h-6 gap-1 border-none px-1.5 text-xs shadow-none">
              <span className={cn("size-1.5 shrink-0 rounded-full", CLASSIFICACAO_DOT[o.classificacao])} />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="SEM_CLASSIFICACAO">{CLASSIFICACAO_LABEL.SEM_CLASSIFICACAO}</SelectItem>
              {PILL_ORDEM.filter((c) => c !== "SEM_CLASSIFICACAO").map((c) => (
                <SelectItem key={c} value={c}>
                  {CLASSIFICACAO_LABEL[c]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="min-w-0">
        <div className="truncate font-medium">{o.cliente.nome}</div>
        <div className="text-muted-foreground truncate text-xs">{o.vendedor.nome}</div>
        {(o.cliente.celular || o.cliente.telefone) && (
          <div className="text-muted-foreground text-xs">{o.cliente.celular || o.cliente.telefone}</div>
        )}
      </div>

      <div className="min-w-0">
        <div className="truncate text-sm font-medium">{resumoItem}</div>
        <div className="text-muted-foreground text-xs">Cadastro {formatarData(o.criadoEm)}</div>
        <StatusBadge tone={vencido ? "danger" : "success"} className="mt-1">
          {vencido ? "Vencido" : `${dias} dias`}
        </StatusBadge>
      </div>

      <div className="min-w-0" onClick={(e) => e.stopPropagation()}>
        <NovoEventoDialog orcamentoId={o.id} />
        {ultimoEvento ? (
          <p className="text-muted-foreground mt-1 line-clamp-2 text-xs">
            <span className="font-medium">{TIPO_EVENTO_LABEL[ultimoEvento.tipo]}</span> — {ultimoEvento.descricao}
          </p>
        ) : (
          <p className="text-muted-foreground mt-1 text-xs italic">Nenhum evento registrado.</p>
        )}
      </div>

      <div className="min-w-0 text-sm">
        {o._count.visualizacoes > 0 ? (
          <>
            <p>
              {o._count.visualizacoes} {o._count.visualizacoes > 1 ? "visualizações" : "visualização"}
              {ultimaVisualizacao && ` em ${formatarData(ultimaVisualizacao.visualizadoEm)}`}
            </p>
            <p className="text-muted-foreground text-xs">Seu orçamento foi lido.</p>
            <StatusBadge tone="success" className="mt-1">
              Lido
            </StatusBadge>
          </>
        ) : (
          <>
            <p>Nenhuma visualização</p>
            <p className="text-muted-foreground text-xs">Seu orçamento não foi lido.</p>
            <StatusBadge tone="neutral" className="mt-1">
              Não lido
            </StatusBadge>
          </>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1" onClick={(e) => e.stopPropagation()}>
        <Button variant="outline" size="icon-sm" asChild title="Baixar orçamento (PDF)">
          <a href={`/api/orcamentos/${o.id}/pdf`} target="_blank" rel="noopener noreferrer">
            <Download className="size-3.5" />
          </a>
        </Button>
        {(o.status === "ENVIADO" || o.status === "APROVADO") && (
          <Button
            variant="outline"
            size="icon-sm"
            disabled={gerandoLink}
            onClick={copiarLink}
            title="Copiar link do orçamento"
          >
            <Link2 className="size-3.5" />
          </Button>
        )}
        {o.status === "ENVIADO" && (
          <>
            <Button
              variant="outline"
              size="icon-sm"
              disabled={atualizarStatus.isPending}
              onClick={() => mudarStatus("APROVADO")}
              title="Aprovar"
              className="text-emerald-600 hover:bg-emerald-500/10 hover:text-emerald-600 dark:text-emerald-400"
            >
              <ThumbsUp className="size-3.5" />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              disabled={atualizarStatus.isPending}
              onClick={() => mudarStatus("REJEITADO")}
              title="Rejeitar"
              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <ThumbsDown className="size-3.5" />
            </Button>
          </>
        )}
        <Button
          variant="outline"
          size="icon-sm"
          disabled={versionar.isPending}
          onClick={versionarOrcamento}
          title="Criar nova versão"
        >
          <CopyPlus className="size-3.5" />
        </Button>
        <Button variant="outline" size="sm" asChild>
          <Link href={`/orcamentos/${o.id}`}>
            <Eye className="size-3.5" />
            Ver
          </Link>
        </Button>
      </div>
    </Card>
  );
}

function NovoEventoDialog({ orcamentoId }: { orcamentoId: string }) {
  const [open, setOpen] = useState(false);
  const criar = useCriarEventoOrcamento(orcamentoId);
  const form = useForm<OrcamentoEventoInput>({
    resolver: zodResolver(orcamentoEventoSchema),
    defaultValues: { tipo: "NOTA", descricao: "" },
  });

  async function onSubmit(values: OrcamentoEventoInput) {
    try {
      await criar.mutateAsync(values);
      toast.success("Evento registrado");
      form.reset({ tipo: "NOTA", descricao: "" });
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="link" size="sm" className="h-auto p-0 text-xs">
          <CalendarPlus className="size-3" />
          Criar evento
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo evento de acompanhamento</DialogTitle>
          <DialogDescription>Registre um contato feito com o cliente sobre este orçamento.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
            <FormField
              control={form.control}
              name="tipo"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tipo</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {TIPOS_EVENTO_ORCAMENTO.map((t) => (
                        <SelectItem key={t} value={t}>
                          {TIPO_EVENTO_LABEL[t]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="descricao"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descrição</FormLabel>
                  <FormControl>
                    <Textarea rows={3} placeholder="O que foi conversado?" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="submit" disabled={criar.isPending}>
                {criar.isPending ? "Salvando..." : "Registrar"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

const COLUNAS_FUNIL: KanbanColumnData[] = [
  { id: "RASCUNHO", nome: "Rascunho" },
  { id: "ENVIADO", nome: "Enviado" },
  { id: "APROVADO", nome: "Aprovado" },
  { id: "REJEITADO", nome: "Rejeitado" },
  { id: "CONVERTIDO", nome: "Convertido" },
  { id: "EXPIRADO", nome: "Expirado" },
];

function OrcamentosFunil({ orcamentos }: { orcamentos: OrcamentoListItem[] }) {
  const router = useRouter();
  const mover = useAtualizarStatusOrcamentoGenerico();

  const cards: KanbanCardData[] = orcamentos.map((o, index) => ({
    id: o.id,
    columnId: o.status,
    position: index,
    title: `#${o.numero} · ${o.cliente.nome}`,
    subtitle: formatCentavos(o.totalCentavos),
    badges: [o.vendedor.nome, { label: CLASSIFICACAO_LABEL[o.classificacao], tone: "neutral" as const }],
  }));

  async function handleCardMove(cardId: string, toColumnId: string) {
    if (!["ENVIADO", "APROVADO", "REJEITADO"].includes(toColumnId)) {
      toast.error("Esse status é definido automaticamente e não pode ser arrastado.");
      return;
    }
    try {
      await mover.mutateAsync({ id: cardId, status: toColumnId as "ENVIADO" | "APROVADO" | "REJEITADO" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível mover o orçamento");
    }
  }

  return (
    <KanbanBoard
      id="orcamentos-funil"
      columns={COLUNAS_FUNIL}
      cards={cards}
      onCardMove={handleCardMove}
      onCardClick={(card) => router.push(`/orcamentos/${card.id}`)}
    />
  );
}
