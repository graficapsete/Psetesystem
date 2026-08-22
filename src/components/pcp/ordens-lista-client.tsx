"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Kanban, Eye, List } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/ui/search-input";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge, type StatusTone } from "@/components/ui/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useQuadroPCP, type QuadroPCP } from "@/hooks/use-pcp";
import { formatCentavos, cn } from "@/lib/utils";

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

// Mesma paleta/hash usada nas tags de capa do card do quadro — mantém a cor
// de cada categoria consistente entre o quadro Kanban e a lista de OS.
const TAG_PALETTE = [
  "bg-emerald-500 text-white",
  "bg-blue-500 text-white",
  "bg-amber-500 text-white",
  "bg-rose-500 text-white",
  "bg-violet-500 text-white",
  "bg-cyan-500 text-white",
  "bg-orange-500 text-white",
  "bg-pink-500 text-white",
];

function corDaTag(label: string): string {
  let hash = 0;
  for (let i = 0; i < label.length; i++) hash = (hash * 31 + label.charCodeAt(i)) >>> 0;
  return TAG_PALETTE[hash % TAG_PALETTE.length];
}

export function OrdensListaClient({ initialData }: { initialData: QuadroPCP }) {
  const { data: board = initialData } = useQuadroPCP(initialData);
  const router = useRouter();
  const [busca, setBusca] = useState("");
  const [categoriasAtivas, setCategoriasAtivas] = useState<Set<string>>(new Set());
  const [prioridadesAtivas, setPrioridadesAtivas] = useState<Set<string>>(new Set());

  const categorias = useMemo(() => {
    const set = new Set<string>();
    for (const o of board.ordensProducao) {
      for (const item of o.orcamento.itens) {
        if (item.produtoTemplate?.categoria) set.add(item.produtoTemplate.categoria);
      }
    }
    return Array.from(set).sort();
  }, [board.ordensProducao]);

  function tagsDoItem(o: (typeof board.ordensProducao)[number]): string[] {
    return Array.from(
      new Set(
        o.orcamento.itens
          .map((item) => item.produtoTemplate?.categoria || item.produtoTemplate?.nome)
          .filter((v): v is string => !!v),
      ),
    );
  }

  const colunasPorId = useMemo(() => new Map(board.colunas.map((c) => [c.id, c.nome])), [board.colunas]);

  const ordens = useMemo(() => {
    const termo = busca.trim().toLowerCase().replace(/^#/, "");
    let filtradas = board.ordensProducao;
    if (categoriasAtivas.size > 0) {
      filtradas = filtradas.filter((o) =>
        o.orcamento.itens.some(
          (item) => item.produtoTemplate?.categoria && categoriasAtivas.has(item.produtoTemplate.categoria),
        ),
      );
    }
    if (prioridadesAtivas.size > 0) {
      filtradas = filtradas.filter((o) => prioridadesAtivas.has(o.prioridade));
    }
    if (termo) {
      filtradas = filtradas.filter(
        (o) => String(o.numero).includes(termo) || o.orcamento.cliente.nome.toLowerCase().includes(termo),
      );
    }
    return [...filtradas].sort((a, b) => {
      if (!a.prazoEntrega && !b.prazoEntrega) return 0;
      if (!a.prazoEntrega) return 1;
      if (!b.prazoEntrega) return -1;
      return new Date(a.prazoEntrega).getTime() - new Date(b.prazoEntrega).getTime();
    });
  }, [board.ordensProducao, busca, categoriasAtivas, prioridadesAtivas]);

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

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Ordens de Serviço</h1>
          <p className="text-muted-foreground">Todas as OS, com etapa, forma de pagamento e prazo de entrega</p>
        </div>
        <Button type="button" variant="outline" size="sm" className="h-7 px-2.5" asChild>
          <Link href="/pcp/quadro">
            <Kanban className="size-3.5" />
            Quadro
          </Link>
        </Button>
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

        <SearchInput
          value={busca}
          onChange={setBusca}
          placeholder="Buscar por número ou cliente..."
          className="ml-auto max-w-xs"
        />
      </div>

      {ordens.length === 0 ? (
        <EmptyState
          icon={List}
          title="Nenhuma ordem de produção encontrada"
          description="Ajuste a busca ou os filtros para ver outros resultados."
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>OS / Cliente</TableHead>
              <TableHead>Etapa</TableHead>
              <TableHead>Forma de pagamento</TableHead>
              <TableHead>Categoria</TableHead>
              <TableHead>Prioridade</TableHead>
              <TableHead>Prazo</TableHead>
              <TableHead>Responsáveis</TableHead>
              <TableHead>Valor</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ordens.map((o) => {
              const prazoDate = o.prazoEntrega ? new Date(o.prazoEntrega) : null;
              const atrasado = prazoDate ? prazoDate < new Date() : false;
              const tags = tagsDoItem(o);
              return (
                <TableRow key={o.id} className="cursor-pointer" onClick={() => router.push(`/pcp/ordens/${o.id}`)}>
                  <TableCell className="font-medium">
                    #{o.numero} · {o.orcamento.cliente.nome}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{colunasPorId.get(o.colunaId) ?? "—"}</Badge>
                  </TableCell>
                  <TableCell>{o.orcamento.formaPagamento ?? <span className="text-muted-foreground">—</span>}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {tags.length === 0 && <span className="text-muted-foreground">—</span>}
                      {tags.map((tag) => (
                        <span key={tag} className={cn("rounded px-1.5 py-0.5 text-[10px] font-semibold", corDaTag(tag))}>
                          {tag}
                        </span>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    {PRIORIDADE_LABEL[o.prioridade] ? (
                      <StatusBadge tone={PRIORIDADE_TONE[o.prioridade]}>{PRIORIDADE_LABEL[o.prioridade]}</StatusBadge>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className={atrasado ? "text-destructive font-medium" : undefined}>
                    {prazoDate ? prazoDate.toLocaleDateString("pt-BR") : "—"}
                  </TableCell>
                  <TableCell>
                    {o.responsaveis.length > 0 ? o.responsaveis.map((r) => r.funcionario.nome).join(", ") : "—"}
                  </TableCell>
                  <TableCell>{formatCentavos(o.orcamento.totalCentavos)}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm" asChild onClick={(e) => e.stopPropagation()}>
                      <Link href={`/pcp/ordens/${o.id}`}>
                        <Eye className="size-3.5" />
                        Ver
                      </Link>
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
