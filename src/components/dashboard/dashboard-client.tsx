"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUp, ArrowDown } from "lucide-react";
import { Line, LineChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatCentavos, cn } from "@/lib/utils";
import type { PapelUsuario } from "@/generated/prisma/enums";
import { PERIODO_LABEL, type PeriodoDashboard } from "@/lib/dashboard-periodos";

const STATUS_LABEL: Record<string, string> = {
  RASCUNHO: "Rascunho",
  ENVIADO: "Enviado",
  APROVADO: "Aprovado",
  REJEITADO: "Rejeitado",
  EXPIRADO: "Expirado",
  CONVERTIDO: "Convertido",
};

interface DashboardData {
  periodo: PeriodoDashboard;
  faturamentoMesCentavos: number;
  faturamentoAnteriorCentavos: number;
  despesasMesCentavos: number;
  despesasAnteriorCentavos: number;
  orcamentosPendentes: { quantidade: number; totalCentavos: number };
  aVencer7Dias: { receberQuantidade: number; receberCentavos: number; pagarQuantidade: number; pagarCentavos: number };
  atrasadas: { receberQuantidade: number; receberCentavos: number; pagarQuantidade: number; pagarCentavos: number };
  ordensEmAberto: number;
  materiaisEstoqueBaixo: number;
  ordensPorColuna: { nome: string; quantidade: number }[];
  fluxoUltimos30Dias: { data: string; entradas: number; saidas: number }[];
  ultimosOrcamentos: { id: string; numero: number; status: string; totalCentavos: number; cliente: string; criadoEm: string }[];
}

function Variacao({ atual, anterior, inverterCor = false }: { atual: number; anterior: number; inverterCor?: boolean }) {
  if (anterior === 0) return null;
  const variacao = (atual - anterior) / anterior;
  if (Math.abs(variacao) < 0.005) return <span className="text-muted-foreground text-xs">estável vs. período anterior</span>;
  const subiu = variacao > 0;
  const bom = inverterCor ? !subiu : subiu;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 text-xs font-medium",
        bom ? "text-emerald-600 dark:text-emerald-400" : "text-destructive",
      )}
    >
      {subiu ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />}
      {Math.abs(variacao * 100).toFixed(1)}% vs. período anterior
    </span>
  );
}

export function DashboardClient({
  usuarioNome,
  empresaNome,
  papel,
  dados,
}: {
  usuarioNome: string;
  empresaNome: string;
  papel: PapelUsuario;
  dados: DashboardData;
}) {
  const router = useRouter();
  const podeVerFinanceiro = papel === "ADMIN" || papel === "FINANCEIRO";
  const podeVerVendas = papel === "ADMIN" || papel === "VENDEDOR";
  const podeVerProducao = papel === "ADMIN" || papel === "PRODUCAO";

  const chartData = dados.fluxoUltimos30Dias.map((d) => ({
    data: new Date(d.data + "T00:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }),
    Entradas: d.entradas / 100,
    Saídas: d.saidas / 100,
  }));

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Olá, {usuarioNome}</h1>
          <p className="text-muted-foreground">Visão geral de {empresaNome}</p>
        </div>
        {podeVerFinanceiro && (
          <Select value={dados.periodo} onValueChange={(v) => router.push(`/dashboard?periodo=${v}`)}>
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(PERIODO_LABEL).map(([valor, label]) => (
                <SelectItem key={valor} value={valor}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {podeVerFinanceiro && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-muted-foreground text-sm font-normal">
                Faturamento ({PERIODO_LABEL[dados.periodo].toLowerCase()})
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-1">
              <div className="text-xl font-semibold text-emerald-600">{formatCentavos(dados.faturamentoMesCentavos)}</div>
              <Variacao atual={dados.faturamentoMesCentavos} anterior={dados.faturamentoAnteriorCentavos} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-muted-foreground text-sm font-normal">
                Despesas ({PERIODO_LABEL[dados.periodo].toLowerCase()})
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-1">
              <div className="text-xl font-semibold text-red-600">{formatCentavos(dados.despesasMesCentavos)}</div>
              <Variacao atual={dados.despesasMesCentavos} anterior={dados.despesasAnteriorCentavos} inverterCor />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-muted-foreground text-sm font-normal">A vencer (7 dias)</CardTitle>
            </CardHeader>
            <CardContent className="text-xl font-semibold">
              {formatCentavos(dados.aVencer7Dias.receberCentavos + dados.aVencer7Dias.pagarCentavos)}
            </CardContent>
          </Card>
          <Card className={dados.atrasadas.receberQuantidade + dados.atrasadas.pagarQuantidade > 0 ? "border-destructive" : ""}>
            <CardHeader>
              <CardTitle className="text-muted-foreground text-sm font-normal">Contas atrasadas</CardTitle>
            </CardHeader>
            <CardContent className="text-xl font-semibold">
              {formatCentavos(dados.atrasadas.receberCentavos + dados.atrasadas.pagarCentavos)}
              <span className="text-muted-foreground ml-2 text-sm font-normal">
                ({dados.atrasadas.receberQuantidade + dados.atrasadas.pagarQuantidade})
              </span>
            </CardContent>
          </Card>
        </div>
      )}

      {(podeVerVendas || podeVerProducao) && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {podeVerVendas && (
            <Card>
              <CardHeader>
                <CardTitle className="text-muted-foreground text-sm font-normal">Orçamentos pendentes</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-xl font-semibold">{dados.orcamentosPendentes.quantidade}</div>
                <div className="text-muted-foreground text-sm">{formatCentavos(dados.orcamentosPendentes.totalCentavos)}</div>
              </CardContent>
            </Card>
          )}
          {podeVerProducao && (
            <Card>
              <CardHeader>
                <CardTitle className="text-muted-foreground text-sm font-normal">OPs em produção</CardTitle>
              </CardHeader>
              <CardContent className="text-xl font-semibold">{dados.ordensEmAberto}</CardContent>
            </Card>
          )}
          {podeVerProducao && dados.materiaisEstoqueBaixo > 0 && (
            <Card className="border-amber-500/40">
              <CardHeader>
                <CardTitle className="text-muted-foreground text-sm font-normal">Estoque baixo</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-xl font-semibold text-amber-600 dark:text-amber-400">
                  {dados.materiaisEstoqueBaixo}
                </div>
                <Link href="/precificacao/materiais?estoqueBaixo=1" className="text-muted-foreground text-sm underline">
                  Ver materiais
                </Link>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {podeVerFinanceiro && chartData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Fluxo de caixa (últimos 30 dias)</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="data" fontSize={11} />
                <YAxis fontSize={11} />
                <Tooltip formatter={(v) => `R$ ${Number(v).toFixed(2)}`} />
                <Line type="monotone" dataKey="Entradas" stroke="#059669" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="Saídas" stroke="#dc2626" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {podeVerProducao && dados.ordensPorColuna.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Produção por etapa</CardTitle>
              <CardDescription>
                <Link href="/pcp/quadro" className="underline">
                  Ver quadro de PCP
                </Link>
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-2">
              {dados.ordensPorColuna.map((c) => (
                <div key={c.nome} className="flex items-center justify-between text-sm">
                  <span>{c.nome}</span>
                  <Badge variant="outline">{c.quantidade}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {podeVerVendas && (
          <Card>
            <CardHeader>
              <CardTitle>Últimos orçamentos</CardTitle>
              <CardDescription>
                <Link href="/orcamentos" className="underline">
                  Ver todos
                </Link>
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-2">
              {dados.ultimosOrcamentos.length === 0 && (
                <p className="text-muted-foreground text-sm">Nenhum orçamento ainda.</p>
              )}
              {dados.ultimosOrcamentos.map((o) => (
                <Link
                  key={o.id}
                  href={`/orcamentos/${o.id}`}
                  className="flex items-center justify-between rounded-md px-2 py-1 text-sm hover:bg-muted"
                >
                  <span>
                    #{o.numero} · {o.cliente}
                  </span>
                  <span className="flex items-center gap-2">
                    {formatCentavos(o.totalCentavos)}
                    <Badge variant="outline">{STATUS_LABEL[o.status]}</Badge>
                  </span>
                </Link>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
