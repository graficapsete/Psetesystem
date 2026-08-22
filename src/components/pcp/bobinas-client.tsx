"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Download, AlertTriangle, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useMateriaisComBobina, useOrdensPorMaterial, type OrdemParaNesting } from "@/hooks/use-bobinas";
import { calcularLayoutBobina, precisaEscolhaDeEmenda } from "@/lib/nesting/engine";
import type { OrientacaoEmenda, PecaNesting } from "@/lib/nesting/types";
import { cn } from "@/lib/utils";

const PALETA_CORES = [
  "#60a5fa",
  "#f472b6",
  "#34d399",
  "#fbbf24",
  "#a78bfa",
  "#fb923c",
  "#22d3ee",
  "#f87171",
];

function corDaOrdem(ordemNumero: number): string {
  return PALETA_CORES[ordemNumero % PALETA_CORES.length];
}

export function BobinasClient() {
  const searchParams = useSearchParams();
  const { data: materiais = [], isLoading: carregandoMateriais } = useMateriaisComBobina();
  const [insumoId, setInsumoId] = useState<string | null>(searchParams.get("material"));
  const { data, isLoading: carregandoOrdens } = useOrdensPorMaterial(insumoId);

  const [ordensSelecionadas, setOrdensSelecionadas] = useState<Set<string>>(new Set());
  const [emendasPorItem, setEmendasPorItem] = useState<Record<string, OrientacaoEmenda>>({});

  const ordens = data?.ordens ?? [];
  const larguraBobina = data?.insumo.larguraBobinaMetros ?? 0;

  // Ao trocar de material/lista, marca todas as OS como selecionadas por padrão.
  const chaveOrdens = ordens.map((o) => o.id).join(",");
  const [ultimaChave, setUltimaChave] = useState("");
  if (chaveOrdens !== ultimaChave) {
    setUltimaChave(chaveOrdens);
    setOrdensSelecionadas(new Set(ordens.map((o) => o.id)));
  }

  function toggleOrdem(id: string) {
    setOrdensSelecionadas((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const { pecas, itensSemMedida } = useMemo(() => {
    const pecas: PecaNesting[] = [];
    const itensSemMedida: { ordemNumero: number; descricao: string }[] = [];

    for (const ordem of ordens) {
      if (!ordensSelecionadas.has(ordem.id)) continue;
      for (const item of ordem.orcamento.itens) {
        if (!item.largura || !item.altura) {
          itensSemMedida.push({ ordemNumero: ordem.numero, descricao: item.descricao });
          continue;
        }
        const quantidade = Math.max(1, Math.round(item.quantidade));
        for (let i = 0; i < quantidade; i++) {
          pecas.push({
            id: `${item.id}-${i}`,
            ordemProducaoId: ordem.id,
            ordemNumero: ordem.numero,
            descricao: item.descricao,
            larguraMetros: item.largura,
            alturaMetros: item.altura,
            emendaEscolhida: emendasPorItem[item.id],
          });
        }
      }
    }
    return { pecas, itensSemMedida };
  }, [ordens, ordensSelecionadas, emendasPorItem]);

  const itensComEscolhaPendente = useMemo(() => {
    const vistos = new Map<string, { ordemNumero: number; descricao: string; itemId: string }>();
    for (const ordem of ordens) {
      if (!ordensSelecionadas.has(ordem.id)) continue;
      for (const item of ordem.orcamento.itens) {
        if (!item.largura || !item.altura) continue;
        if (emendasPorItem[item.id]) continue;
        if (precisaEscolhaDeEmenda({ larguraMetros: item.largura, alturaMetros: item.altura }, larguraBobina)) {
          vistos.set(item.id, { ordemNumero: ordem.numero, descricao: item.descricao, itemId: item.id });
        }
      }
    }
    return Array.from(vistos.values());
  }, [ordens, ordensSelecionadas, larguraBobina, emendasPorItem]);

  const resultado = useMemo(() => {
    if (pecas.length === 0 || larguraBobina <= 0) return null;
    return calcularLayoutBobina(pecas, larguraBobina);
  }, [pecas, larguraBobina]);

  const ordemIdsParaZip = Array.from(ordensSelecionadas).join(",");
  const totalArquivos = ordens
    .filter((o) => ordensSelecionadas.has(o.id))
    .reduce((acc, o) => acc + o.arquivos.length, 0);

  const escalaPx = larguraBobina > 0 ? Math.min(420 / larguraBobina, 160) : 0;

  return (
    <div className="grid gap-4">
      <div>
        <Link href="/pcp/quadro" className="text-muted-foreground hover:text-foreground mb-1 inline-flex items-center gap-1 text-sm">
          <ArrowLeft className="size-3.5" />
          Voltar para o PCP
        </Link>
        <h1 className="text-2xl font-semibold">Organização de bobinas</h1>
        <p className="text-muted-foreground">
          Agrupe ordens de produção por material e veja como as peças se organizariam na bobina
        </p>
      </div>

      <Card>
        <CardContent className="flex flex-wrap items-center gap-3 pt-6">
          <div className="grid gap-1">
            <span className="text-xs font-medium">Material</span>
            <Select value={insumoId ?? ""} onValueChange={(v) => setInsumoId(v)}>
              <SelectTrigger className="w-64">
                <SelectValue placeholder={carregandoMateriais ? "Carregando..." : "Selecione um material"} />
              </SelectTrigger>
              <SelectContent>
                {materiais.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.nome} · bobina {m.larguraBobinaMetros}m
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {materiais.length === 0 && !carregandoMateriais && (
            <p className="text-muted-foreground text-sm">
              Nenhum material com largura de bobina cadastrada.{" "}
              <Link href="/precificacao/materiais" className="underline">
                Configure em Materiais
              </Link>
              .
            </p>
          )}
        </CardContent>
      </Card>

      {insumoId && carregandoOrdens && <p className="text-muted-foreground text-sm">Carregando ordens...</p>}

      {insumoId && !carregandoOrdens && ordens.length === 0 && (
        <p className="text-muted-foreground text-sm">Nenhuma ordem de produção em aberto usa este material.</p>
      )}

      {ordens.length > 0 && (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Ordens de produção ({ordens.length})</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3">
              {ordens.map((ordem) => (
                <OrdemLinha
                  key={ordem.id}
                  ordem={ordem}
                  larguraBobina={larguraBobina}
                  incluida={ordensSelecionadas.has(ordem.id)}
                  onToggle={() => toggleOrdem(ordem.id)}
                  emendasPorItem={emendasPorItem}
                  onEscolherEmenda={(itemId, emenda) =>
                    setEmendasPorItem((prev) => ({ ...prev, [itemId]: emenda }))
                  }
                />
              ))}
            </CardContent>
          </Card>

          {itensSemMedida.length > 0 && (
            <div className="text-muted-foreground flex items-start gap-2 rounded-md border p-3 text-sm">
              <AlertTriangle className="text-muted-foreground mt-0.5 size-4 shrink-0" />
              <span>
                {itensSemMedida.length} item(ns) sem largura/altura cadastradas foram ignorados no layout:{" "}
                {itensSemMedida.map((i) => `#${i.ordemNumero} ${i.descricao}`).join(", ")}
              </span>
            </div>
          )}

          {itensComEscolhaPendente.length > 0 && (
            <div className="text-destructive flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              <span>
                Escolha a emenda (acima) para os itens maiores que a bobina nos dois sentidos:{" "}
                {itensComEscolhaPendente.map((i) => `#${i.ordemNumero} ${i.descricao}`).join(", ")}
              </span>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={totalArquivos === 0} asChild>
              <a href={`/api/pcp/bobinas/download?ordens=${ordemIdsParaZip}`} target="_blank" rel="noopener noreferrer">
                <Download className="size-4" />
                Baixar {totalArquivos} arquivo(s) de arte das OS selecionadas
              </a>
            </Button>
          </div>

          {resultado && (
            <Card>
              <CardHeader>
                <CardTitle>Layout na bobina</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4">
                <div className="flex flex-wrap gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Comprimento necessário: </span>
                    <span className="font-medium">{resultado.comprimentoTotalMetros.toFixed(2)} m</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Aproveitamento: </span>
                    <span className="font-medium">{(resultado.aproveitamentoPercentual * 100).toFixed(1)}%</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Peças com emenda: </span>
                    <span className="font-medium">{resultado.pecasComEmenda.length}</span>
                  </div>
                </div>

                <div className="max-h-[600px] overflow-auto rounded-md border p-4">
                  <svg
                    width={larguraBobina * escalaPx}
                    height={Math.max(resultado.comprimentoTotalMetros * escalaPx, 40)}
                    role="img"
                    aria-label="Layout da bobina"
                  >
                    {resultado.segmentos.map((seg) => (
                      <g key={seg.id}>
                        <rect
                          x={seg.x * escalaPx}
                          y={seg.y * escalaPx}
                          width={Math.max(seg.largura * escalaPx - 1, 1)}
                          height={Math.max(seg.comprimento * escalaPx - 1, 1)}
                          fill={corDaOrdem(seg.ordemNumero)}
                          fillOpacity={0.35}
                          stroke={corDaOrdem(seg.ordemNumero)}
                          strokeWidth={seg.emenda ? 2 : 1}
                          strokeDasharray={seg.emenda ? "6 3" : undefined}
                        />
                        {seg.largura * escalaPx > 40 && seg.comprimento * escalaPx > 16 && (
                          <text
                            x={seg.x * escalaPx + 4}
                            y={seg.y * escalaPx + 14}
                            fontSize={10}
                            fill="currentColor"
                          >
                            #{seg.ordemNumero}
                            {seg.totalSegmentos > 1 ? ` (${seg.segmentoIndice}/${seg.totalSegmentos})` : ""}
                          </text>
                        )}
                      </g>
                    ))}
                  </svg>
                </div>

                <div className="flex flex-wrap gap-3 text-xs">
                  {Array.from(new Set(resultado.segmentos.map((s) => s.ordemNumero))).map((numero) => (
                    <span key={numero} className="flex items-center gap-1.5">
                      <span
                        className="inline-block size-3 rounded-sm"
                        style={{ backgroundColor: corDaOrdem(numero), opacity: 0.6 }}
                      />
                      OP #{numero}
                    </span>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}

function OrdemLinha({
  ordem,
  larguraBobina,
  incluida,
  onToggle,
  emendasPorItem,
  onEscolherEmenda,
}: {
  ordem: OrdemParaNesting;
  larguraBobina: number;
  incluida: boolean;
  onToggle: () => void;
  emendasPorItem: Record<string, OrientacaoEmenda>;
  onEscolherEmenda: (itemId: string, emenda: OrientacaoEmenda) => void;
}) {
  return (
    <div className={cn("rounded-md border p-3", !incluida && "opacity-50")}>
      <div className="flex items-center gap-2">
        <Checkbox checked={incluida} onCheckedChange={onToggle} />
        <span className="font-medium">
          OP #{ordem.numero} · {ordem.orcamento.cliente.nome}
        </span>
        {ordem.arquivos.length > 0 && (
          <Badge variant="secondary" className="text-[10px]">
            {ordem.arquivos.length} arquivo(s)
          </Badge>
        )}
      </div>
      <div className="mt-2 grid gap-1.5 pl-6">
        {ordem.orcamento.itens.map((item) => {
          const precisaEscolha =
            item.largura && item.altura
              ? precisaEscolhaDeEmenda({ larguraMetros: item.largura, alturaMetros: item.altura }, larguraBobina)
              : false;
          return (
            <div key={item.id} className="flex flex-wrap items-center gap-2 text-sm">
              <span>{item.descricao}</span>
              <span className="text-muted-foreground text-xs">
                {item.largura && item.altura
                  ? `${item.largura.toFixed(2)}×${item.altura.toFixed(2)}m · qtd. ${item.quantidade}`
                  : "sem medidas"}
              </span>
              {precisaEscolha && (
                <div className="flex gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant={emendasPorItem[item.id] === "VERTICAL" ? "default" : "outline"}
                    className="h-6 px-2 text-[11px]"
                    onClick={() => onEscolherEmenda(item.id, "VERTICAL")}
                  >
                    Emenda vertical
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={emendasPorItem[item.id] === "HORIZONTAL" ? "default" : "outline"}
                    className="h-6 px-2 text-[11px]"
                    onClick={() => onEscolherEmenda(item.id, "HORIZONTAL")}
                  >
                    Emenda horizontal
                  </Button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
