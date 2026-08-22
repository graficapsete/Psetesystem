"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Layers, ListChecks } from "lucide-react";
import { KanbanBoard } from "@/components/kanban/kanban-board";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StatusBadge, type StatusTone } from "@/components/ui/status-badge";
import type { KanbanCardData, KanbanColumnData } from "@/components/kanban/types";
import { useMoverOrdemProducao, useQuadroPCP, type QuadroPCP, type KanbanColunaItem } from "@/hooks/use-pcp";
import { ColunaFormDialog } from "@/components/pcp/coluna-form-dialog";
import { formatCentavos, cn } from "@/lib/utils";
import { useSugerirResumoPCP } from "@/hooks/use-ia";
import { ResumoIaDialog } from "@/components/ia/resumo-ia-dialog";

const PRIORIDADE_LABEL: Record<string, string> = {
  BAIXA: "Baixa",
  NORMAL: "",
  ALTA: "Alta",
  URGENTE: "Urgente",
};

const PRIORIDADE_FILTRO_LABEL: Record<string, string> = {
  BAIXA: "Baixa",
  NORMAL: "Normal",
  ALTA: "Alta",
  URGENTE: "Urgente",
};

const PRIORIDADE_TONE: Record<string, StatusTone> = {
  BAIXA: "neutral",
  NORMAL: "neutral",
  ALTA: "warning",
  URGENTE: "danger",
};

export function PcpBoardClient({ initialData }: { initialData: QuadroPCP }) {
  const { data: board = initialData } = useQuadroPCP(initialData);
  const mover = useMoverOrdemProducao();
  const sugerirResumoPCP = useSugerirResumoPCP();
  const router = useRouter();
  const [categoriasAtivas, setCategoriasAtivas] = useState<Set<string>>(new Set());
  const [prioridadesAtivas, setPrioridadesAtivas] = useState<Set<string>>(new Set());
  const [colunaDialog, setColunaDialog] = useState<{ open: boolean; coluna: KanbanColunaItem | null }>({
    open: false,
    coluna: null,
  });

  const categorias = useMemo(() => {
    const set = new Set<string>();
    for (const o of board.ordensProducao) {
      for (const item of o.orcamento.itens) {
        if (item.produtoTemplate?.categoria) set.add(item.produtoTemplate.categoria);
      }
    }
    return Array.from(set).sort();
  }, [board.ordensProducao]);

  const ordensFiltradas = board.ordensProducao.filter((o) => {
    if (categoriasAtivas.size > 0) {
      const bate = o.orcamento.itens.some(
        (item) => item.produtoTemplate?.categoria && categoriasAtivas.has(item.produtoTemplate.categoria),
      );
      if (!bate) return false;
    }
    if (prioridadesAtivas.size > 0 && !prioridadesAtivas.has(o.prioridade)) return false;
    return true;
  });

  function tagsDoItem(o: (typeof ordensFiltradas)[number]): string[] {
    return Array.from(
      new Set(
        o.orcamento.itens
          .map((item) => item.produtoTemplate?.categoria || item.produtoTemplate?.nome)
          .filter((v): v is string => !!v),
      ),
    );
  }

  const cards: KanbanCardData[] = ordensFiltradas.map((o) => {
    const prazoDate = o.prazoEntrega ? new Date(o.prazoEntrega) : null;
    const atrasado = prazoDate ? prazoDate < new Date() : false;

    const badges: (string | { label: string; tone: StatusTone })[] = [];
    if (PRIORIDADE_LABEL[o.prioridade]) {
      badges.push({ label: PRIORIDADE_LABEL[o.prioridade], tone: PRIORIDADE_TONE[o.prioridade] });
    }
    for (const r of o.responsaveis) badges.push(r.funcionario.nome);

    const arquivoCapa = o.arquivos[0];

    return {
      id: o.id,
      columnId: o.colunaId,
      position: o.posicao,
      title: `#${o.numero} · ${o.orcamento.cliente.nome}`,
      subtitle: formatCentavos(o.orcamento.totalCentavos),
      imageUrl: arquivoCapa ? `/api/pcp/ordens/${o.id}/arquivos/${arquivoCapa.id}` : null,
      tags: tagsDoItem(o),
      dueDate: prazoDate ? { label: prazoDate.toLocaleDateString("pt-BR"), overdue: atrasado } : null,
      badges,
      accentTone: atrasado ? "danger" : PRIORIDADE_TONE[o.prioridade],
    };
  });

  function toggleCategoria(categoria: string) {
    setCategoriasAtivas((prev) => {
      const next = new Set(prev);
      if (next.has(categoria)) next.delete(categoria);
      else next.add(categoria);
      return next;
    });
  }

  function togglePrioridade(prioridade: string) {
    setPrioridadesAtivas((prev) => {
      const next = new Set(prev);
      if (next.has(prioridade)) next.delete(prioridade);
      else next.add(prioridade);
      return next;
    });
  }

  function handleCardClick(card: { id: string }) {
    router.push(`/pcp/ordens/${card.id}`);
  }

  async function handleCardMove(cardId: string, toColumnId: string, toPosition: number) {
    try {
      await mover.mutateAsync({ id: cardId, colunaId: toColumnId, posicao: toPosition });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao mover card");
    }
  }

  function abrirNovaColuna() {
    setColunaDialog({ open: true, coluna: null });
  }

  function editarColuna(column: KanbanColumnData) {
    const coluna = board.colunas.find((c) => c.id === column.id) ?? null;
    setColunaDialog({ open: true, coluna });
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">PCP — Produção</h1>
          <p className="text-muted-foreground">Arraste os cards entre as colunas para atualizar o status</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <ResumoIaDialog
            titulo="Resumo de riscos do quadro"
            descricao="Análise do estado atual do quadro PCP — só leitura, nada é alterado."
            onGerar={() => sugerirResumoPCP.mutateAsync()}
          />
          <Button type="button" variant="outline" size="sm" className="h-7 px-2.5" asChild>
            <Link href="/pcp/ordens">
              <ListChecks className="size-3.5" />
              OS
            </Link>
          </Button>
          <Button type="button" variant="outline" size="sm" className="h-7 px-2.5" asChild>
            <Link href="/pcp/bobinas">
              <Layers className="size-3.5" />
              Bobinas
            </Link>
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {categorias.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-muted-foreground text-xs font-medium">Categoria:</span>
            {categorias.map((categoria) => (
              <Badge
                key={categoria}
                variant={categoriasAtivas.has(categoria) ? "default" : "outline"}
                className={cn("cursor-pointer select-none", !categoriasAtivas.has(categoria) && "hover:bg-muted")}
                onClick={() => toggleCategoria(categoria)}
              >
                {categoria}
              </Badge>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-muted-foreground text-xs font-medium">Prioridade:</span>
          {Object.entries(PRIORIDADE_FILTRO_LABEL).map(([valor, label]) => {
            const ativa = prioridadesAtivas.has(valor);
            return (
              <button
                key={valor}
                type="button"
                onClick={() => togglePrioridade(valor)}
                className={cn(
                  "rounded-full transition-opacity",
                  prioridadesAtivas.size > 0 && !ativa && "opacity-40 hover:opacity-70",
                )}
              >
                <StatusBadge tone={PRIORIDADE_TONE[valor]}>{label}</StatusBadge>
              </button>
            );
          })}
        </div>

        {(categoriasAtivas.size > 0 || prioridadesAtivas.size > 0) && (
          <Button
            variant="ghost"
            size="sm"
            className="h-6 px-2 text-xs"
            onClick={() => {
              setCategoriasAtivas(new Set());
              setPrioridadesAtivas(new Set());
            }}
          >
            Limpar filtros
          </Button>
        )}
      </div>

      <KanbanBoard
        id="pcp-board"
        columns={board.colunas.sort((a, b) => a.ordem - b.ordem)}
        cards={cards}
        onCardMove={handleCardMove}
        onCardClick={handleCardClick}
        onEditColumn={editarColuna}
        onAddColumn={abrirNovaColuna}
      />

      <ColunaFormDialog
        coluna={colunaDialog.coluna}
        open={colunaDialog.open}
        onOpenChange={(open) => setColunaDialog((s) => ({ ...s, open }))}
      />
    </div>
  );
}
