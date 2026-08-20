"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  TrendingUp,
  TrendingDown,
  ShoppingBag,
  AlertTriangle,
  Factory,
  Wallet,
  Boxes,
  Truck,
  ScrollText,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatCentavos, formatPercentual, cn } from "@/lib/utils";
import { PERIODO_LABEL, type PeriodoDashboard } from "@/lib/dashboard-periodos";

interface RelatorioGerencial {
  periodo: PeriodoDashboard;
  dre: {
    receitasCentavos: number;
    despesasCentavos: number;
    custosFixosMensaisCentavos: number;
    resultadoCentavos: number;
    margemPercentual: number;
  };
  vendas: {
    totalVendidoCentavos: number;
    qtdVendas: number;
    ticketMedioCentavos: number;
    taxaConversao: number;
    rankingVendedores: { nome: string; totalCentavos: number; qtd: number }[];
  };
  inadimplencia: {
    receberTotalCentavos: number;
    receberQtd: number;
    pagarTotalCentavos: number;
    pagarQtd: number;
  };
  producao: {
    porColuna: { nome: string; quantidade: number }[];
    gargalo: { nome: string; quantidade: number } | null;
    tempoMedioDias: number;
    totalOrdensAtivas: number;
  };
  comissoesPendentes: { totalCentavos: number; qtd: number };
  estoqueCriticoQtd: number;
  entregasPendentes: { aguardando: number; saiu: number };
  notasFiscaisPeriodo: { qtd: number; totalCentavos: number };
}

function CardKpi({
  icon: Icon,
  titulo,
  descricao,
  href,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  titulo: string;
  descricao?: string;
  href?: string;
  children: React.ReactNode;
}) {
  const conteudo = (
    <Card className={cn(href && "transition-colors hover:bg-accent/40")}>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Icon className="text-muted-foreground size-4" />
          <CardTitle className="text-sm font-medium">{titulo}</CardTitle>
        </div>
        {descricao && <CardDescription>{descricao}</CardDescription>}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
  if (!href) return conteudo;
  return (
    <Link href={href} className="block">
      {conteudo}
    </Link>
  );
}

export function RelatorioGerencialClient({ dados }: { dados: RelatorioGerencial }) {
  const router = useRouter();
  const resultadoPositivo = dados.dre.resultadoCentavos >= 0;

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Relatórios Gerenciais</h1>
          <p className="text-muted-foreground">Visão executiva rápida — clique em um card para ver o detalhamento.</p>
        </div>
        <Select value={dados.periodo} onValueChange={(v) => router.push(`/relatorios/gerencial?periodo=${v}`)}>
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(PERIODO_LABEL).map(([valor, label]) => (
              <SelectItem key={valor} value={valor as PeriodoDashboard}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <CardKpi
          icon={resultadoPositivo ? TrendingUp : TrendingDown}
          titulo="Resultado (DRE gerencial)"
          descricao="Receitas − despesas do período"
          href="/relatorios/financeiro"
        >
          <div className={cn("text-2xl font-semibold", resultadoPositivo ? "text-emerald-700 dark:text-emerald-400" : "text-destructive")}>
            {formatCentavos(dados.dre.resultadoCentavos)}
          </div>
          <div className="text-muted-foreground mt-1 text-xs">
            Receitas {formatCentavos(dados.dre.receitasCentavos)} · Despesas {formatCentavos(dados.dre.despesasCentavos)}
          </div>
          <div className="text-muted-foreground text-xs">
            Margem {formatPercentual(dados.dre.margemPercentual)} · Custo fixo mensal{" "}
            {formatCentavos(dados.dre.custosFixosMensaisCentavos)}
          </div>
        </CardKpi>

        <CardKpi
          icon={ShoppingBag}
          titulo="Vendas"
          descricao="Orçamentos aprovados/convertidos no período"
          href="/relatorios/vendas"
        >
          <div className="text-2xl font-semibold">{formatCentavos(dados.vendas.totalVendidoCentavos)}</div>
          <div className="text-muted-foreground mt-1 text-xs">
            {dados.vendas.qtdVendas} venda{dados.vendas.qtdVendas === 1 ? "" : "s"} · ticket médio{" "}
            {formatCentavos(dados.vendas.ticketMedioCentavos)}
          </div>
          <div className="text-muted-foreground text-xs">
            Conversão {formatPercentual(dados.vendas.taxaConversao)} dos orçamentos enviados
          </div>
          {dados.vendas.rankingVendedores.length > 0 && (
            <ul className="mt-2 grid gap-0.5 text-xs">
              {dados.vendas.rankingVendedores.slice(0, 3).map((v) => (
                <li key={v.nome} className="flex justify-between gap-2">
                  <span className="truncate">{v.nome}</span>
                  <span className="font-medium tabular-nums">{formatCentavos(v.totalCentavos)}</span>
                </li>
              ))}
            </ul>
          )}
        </CardKpi>

        <CardKpi
          icon={AlertTriangle}
          titulo="Inadimplência"
          descricao="Contas vencidas e ainda não quitadas"
          href="/relatorios/financeiro"
        >
          <div className="text-destructive text-2xl font-semibold">
            {formatCentavos(dados.inadimplencia.receberTotalCentavos)}
          </div>
          <div className="text-muted-foreground mt-1 text-xs">
            {dados.inadimplencia.receberQtd} conta{dados.inadimplencia.receberQtd === 1 ? "" : "s"} a receber atrasada
            {dados.inadimplencia.receberQtd === 1 ? "" : "s"}
          </div>
          <div className="text-muted-foreground text-xs">
            A pagar atrasado: {formatCentavos(dados.inadimplencia.pagarTotalCentavos)} ({dados.inadimplencia.pagarQtd})
          </div>
        </CardKpi>

        <CardKpi icon={Factory} titulo="Produção" descricao="Ordens de produção ativas" href="/pcp/quadro">
          <div className="text-2xl font-semibold">{dados.producao.totalOrdensAtivas}</div>
          <div className="text-muted-foreground mt-1 text-xs">
            {dados.producao.gargalo
              ? `Gargalo: "${dados.producao.gargalo.nome}" com ${dados.producao.gargalo.quantidade} OP(s)`
              : "Sem colunas de PCP configuradas"}
          </div>
          <div className="text-muted-foreground text-xs">
            Tempo médio de produção: {dados.producao.tempoMedioDias > 0 ? `${dados.producao.tempoMedioDias} dias` : "—"}
          </div>
        </CardKpi>

        <CardKpi
          icon={Wallet}
          titulo="Comissões pendentes"
          descricao="A pagar a vendedores e indicadores"
          href="/financeiro/contas-a-pagar"
        >
          <div className="text-2xl font-semibold">{formatCentavos(dados.comissoesPendentes.totalCentavos)}</div>
          <div className="text-muted-foreground mt-1 text-xs">
            {dados.comissoesPendentes.qtd} lançamento{dados.comissoesPendentes.qtd === 1 ? "" : "s"} pendente
            {dados.comissoesPendentes.qtd === 1 ? "" : "s"}
          </div>
        </CardKpi>

        <CardKpi
          icon={Boxes}
          titulo="Estoque crítico"
          descricao="Materiais no ou abaixo do mínimo"
          href="/precificacao/materiais?estoqueBaixo=1"
        >
          <div className={cn("text-2xl font-semibold", dados.estoqueCriticoQtd > 0 && "text-amber-700 dark:text-amber-400")}>
            {dados.estoqueCriticoQtd}
          </div>
          <div className="text-muted-foreground mt-1 text-xs">
            {dados.estoqueCriticoQtd === 0 ? "Nenhum material em alerta" : "Material(is) precisando de reposição"}
          </div>
        </CardKpi>

        <CardKpi icon={Truck} titulo="Entregas pendentes" descricao="Ordens aguardando ou em rota" href="/entregas">
          <div className="text-2xl font-semibold">{dados.entregasPendentes.aguardando + dados.entregasPendentes.saiu}</div>
          <div className="text-muted-foreground mt-1 text-xs">
            {dados.entregasPendentes.aguardando} aguardando · {dados.entregasPendentes.saiu} saíram para entrega
          </div>
        </CardKpi>

        <CardKpi
          icon={ScrollText}
          titulo="Notas fiscais no período"
          descricao="Registradas e vinculadas ao faturamento"
          href="/notas-fiscais"
        >
          <div className="text-2xl font-semibold">{formatCentavos(dados.notasFiscaisPeriodo.totalCentavos)}</div>
          <div className="text-muted-foreground mt-1 text-xs">
            {dados.notasFiscaisPeriodo.qtd} nota{dados.notasFiscaisPeriodo.qtd === 1 ? "" : "s"} emitida
            {dados.notasFiscaisPeriodo.qtd === 1 ? "" : "s"}
          </div>
        </CardKpi>
      </div>
    </div>
  );
}
