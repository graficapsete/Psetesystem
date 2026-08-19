"use client";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCentavos, formatPercentual } from "@/lib/utils";
import { baixarCsv } from "@/lib/csv";
import { Download } from "lucide-react";

interface ProdutoResumo {
  nome: string;
  custoTotalCentavos: number;
  precoTotalCentavos: number;
  qtd: number;
  margemRealizadaPercentual: number;
}

export function RelatorioPrecificacaoClient({ dados }: { dados: ProdutoResumo[] }) {
  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Relatório de Precificação</h1>
          <p className="text-muted-foreground">Margem realizada por produto (orçamentos aprovados/convertidos)</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            baixarCsv(
              "margem-por-produto.csv",
              dados.map((p) => ({
                produto: p.nome,
                itens: p.qtd,
                custoTotal: (p.custoTotalCentavos / 100).toFixed(2),
                precoTotal: (p.precoTotalCentavos / 100).toFixed(2),
                margemPercentual: (p.margemRealizadaPercentual * 100).toFixed(1),
              })),
            )
          }
        >
          <Download className="size-3.5" />
          Exportar CSV
        </Button>
      </div>

      <Card>
        <CardContent className="pt-6">
          {dados.length === 0 ? (
            <p className="text-muted-foreground text-sm">Nenhum item de orçamento aprovado ainda.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Produto</TableHead>
                  <TableHead>Itens vendidos</TableHead>
                  <TableHead>Custo total</TableHead>
                  <TableHead>Preço total</TableHead>
                  <TableHead className="text-right">Margem realizada</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dados.map((p) => (
                  <TableRow key={p.nome}>
                    <TableCell className="font-medium">{p.nome}</TableCell>
                    <TableCell>{p.qtd}</TableCell>
                    <TableCell>{formatCentavos(p.custoTotalCentavos)}</TableCell>
                    <TableCell>{formatCentavos(p.precoTotalCentavos)}</TableCell>
                    <TableCell className="text-right">
                      <Badge variant={p.margemRealizadaPercentual < 0.2 ? "destructive" : "default"}>
                        {formatPercentual(p.margemRealizadaPercentual)}
                      </Badge>
                    </TableCell>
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
