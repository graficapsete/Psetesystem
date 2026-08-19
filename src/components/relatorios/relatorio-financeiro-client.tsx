"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCentavos } from "@/lib/utils";
import { baixarCsv } from "@/lib/csv";
import { Download } from "lucide-react";

interface ContaResumo {
  descricao: string;
  valorCentavos: number;
  dataVencimento: string;
}

export function RelatorioFinanceiroClient({
  dados,
}: {
  dados: {
    receitasCentavos: number;
    despesasCentavos: number;
    lucroCentavos: number;
    custosFixosMensaisCentavos: number;
    inadimplencia: { contas: (ContaResumo & { cliente: string })[]; totalCentavos: number };
    contasPagarAtrasadas: { contas: (ContaResumo & { fornecedor: string })[]; totalCentavos: number };
  };
}) {
  return (
    <div className="grid gap-4">
      <div>
        <h1 className="text-2xl font-semibold">Relatório Financeiro</h1>
        <p className="text-muted-foreground">DRE simplificado e inadimplência</p>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-muted-foreground text-sm font-normal">Receitas</CardTitle>
          </CardHeader>
          <CardContent className="text-xl font-semibold text-emerald-600">
            {formatCentavos(dados.receitasCentavos)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-muted-foreground text-sm font-normal">Despesas</CardTitle>
          </CardHeader>
          <CardContent className="text-xl font-semibold text-red-600">
            {formatCentavos(dados.despesasCentavos)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-muted-foreground text-sm font-normal">Lucro</CardTitle>
          </CardHeader>
          <CardContent className="text-xl font-semibold">{formatCentavos(dados.lucroCentavos)}</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-muted-foreground text-sm font-normal">Custos fixos/mês</CardTitle>
          </CardHeader>
          <CardContent className="text-xl font-semibold">
            {formatCentavos(dados.custosFixosMensaisCentavos)}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Inadimplência (contas a receber atrasadas) — {formatCentavos(dados.inadimplencia.totalCentavos)}</CardTitle>
          <Button
            variant="outline"
            size="sm"
            onClick={() => baixarCsv("inadimplencia.csv", dados.inadimplencia.contas as unknown as Record<string, string | number>[])}
          >
            <Download className="size-3.5" />
            Exportar CSV
          </Button>
        </CardHeader>
        <CardContent>
          {dados.inadimplencia.contas.length === 0 ? (
            <p className="text-muted-foreground text-sm">Nenhuma conta em atraso.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Descrição</TableHead>
                  <TableHead>Vencimento</TableHead>
                  <TableHead className="text-right">Valor</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dados.inadimplencia.contas.map((c, i) => (
                  <TableRow key={i}>
                    <TableCell>{c.cliente}</TableCell>
                    <TableCell>{c.descricao}</TableCell>
                    <TableCell>{new Date(c.dataVencimento).toLocaleDateString("pt-BR")}</TableCell>
                    <TableCell className="text-right">{formatCentavos(c.valorCentavos)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            Contas a pagar atrasadas — {formatCentavos(dados.contasPagarAtrasadas.totalCentavos)}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {dados.contasPagarAtrasadas.contas.length === 0 ? (
            <p className="text-muted-foreground text-sm">Nenhuma conta em atraso.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fornecedor</TableHead>
                  <TableHead>Descrição</TableHead>
                  <TableHead>Vencimento</TableHead>
                  <TableHead className="text-right">Valor</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dados.contasPagarAtrasadas.contas.map((c, i) => (
                  <TableRow key={i}>
                    <TableCell>{c.fornecedor}</TableCell>
                    <TableCell>{c.descricao}</TableCell>
                    <TableCell>{new Date(c.dataVencimento).toLocaleDateString("pt-BR")}</TableCell>
                    <TableCell className="text-right">{formatCentavos(c.valorCentavos)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
