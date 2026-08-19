"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function RelatorioProducaoClient({
  dados,
}: {
  dados: {
    totalOrdens: number;
    concluidas: number;
    porColuna: { coluna: string; quantidade: number }[];
    tempoMedioDias: number;
  };
}) {
  return (
    <div className="grid gap-4">
      <div>
        <h1 className="text-2xl font-semibold">Relatório de Produção</h1>
        <p className="text-muted-foreground">Distribuição das Ordens de Produção no quadro de PCP</p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-muted-foreground text-sm font-normal">Total de OPs</CardTitle>
          </CardHeader>
          <CardContent className="text-xl font-semibold">{dados.totalOrdens}</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-muted-foreground text-sm font-normal">Concluídas</CardTitle>
          </CardHeader>
          <CardContent className="text-xl font-semibold">{dados.concluidas}</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-muted-foreground text-sm font-normal">Tempo médio de produção</CardTitle>
          </CardHeader>
          <CardContent className="text-xl font-semibold">{dados.tempoMedioDias} dias</CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Ordens por coluna do quadro</CardTitle>
        </CardHeader>
        <CardContent className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dados.porColuna}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="coluna" fontSize={12} />
              <YAxis fontSize={12} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="quantidade" fill="var(--primary)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
