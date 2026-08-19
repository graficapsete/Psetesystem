"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCentavos } from "@/lib/utils";
import { baixarCsv } from "@/lib/csv";
import { Download } from "lucide-react";

interface VendedorResumo {
  nome: string;
  totalVendidoCentavos: number;
  comissaoCentavos: number;
  qtd: number;
}
interface ClienteResumo {
  nome: string;
  totalCentavos: number;
  qtd: number;
}

export function RelatorioVendasClient({
  dados,
}: {
  dados: { porVendedor: VendedorResumo[]; porCliente: ClienteResumo[]; totalGeralCentavos: number };
}) {
  const chartData = dados.porVendedor.map((v) => ({ nome: v.nome, total: v.totalVendidoCentavos / 100 }));

  return (
    <div className="grid gap-4">
      <div>
        <h1 className="text-2xl font-semibold">Relatório de Vendas</h1>
        <p className="text-muted-foreground">
          Total vendido (orçamentos aprovados/convertidos): {formatCentavos(dados.totalGeralCentavos)}
        </p>
      </div>

      {chartData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Vendas por vendedor</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="nome" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip formatter={(v) => `R$ ${Number(v).toFixed(2)}`} />
                <Bar dataKey="total" fill="var(--primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Por vendedor</CardTitle>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              baixarCsv(
                "vendas-por-vendedor.csv",
                dados.porVendedor.map((v) => ({
                  vendedor: v.nome,
                  quantidade: v.qtd,
                  totalVendido: (v.totalVendidoCentavos / 100).toFixed(2),
                  comissao: (v.comissaoCentavos / 100).toFixed(2),
                })),
              )
            }
          >
            <Download className="size-3.5" />
            Exportar CSV
          </Button>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Vendedor</TableHead>
                <TableHead>Qtd. orçamentos</TableHead>
                <TableHead>Total vendido</TableHead>
                <TableHead className="text-right">Comissão</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {dados.porVendedor.map((v) => (
                <TableRow key={v.nome}>
                  <TableCell className="font-medium">{v.nome}</TableCell>
                  <TableCell>{v.qtd}</TableCell>
                  <TableCell>{formatCentavos(v.totalVendidoCentavos)}</TableCell>
                  <TableCell className="text-right">{formatCentavos(v.comissaoCentavos)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Por cliente</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Cliente</TableHead>
                <TableHead>Qtd. orçamentos</TableHead>
                <TableHead className="text-right">Total comprado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {dados.porCliente.map((c) => (
                <TableRow key={c.nome}>
                  <TableCell className="font-medium">{c.nome}</TableCell>
                  <TableCell>{c.qtd}</TableCell>
                  <TableCell className="text-right">{formatCentavos(c.totalCentavos)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
