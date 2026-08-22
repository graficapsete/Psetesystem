"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useFluxoCaixa, type ResumoFluxoCaixa } from "@/hooks/use-financeiro";
import { formatCentavos } from "@/lib/utils";
import { useSugerirResumoFinanceiro } from "@/hooks/use-ia";
import { ResumoIaDialog } from "@/components/ia/resumo-ia-dialog";

export function FluxoCaixaClient({ initialData }: { initialData: ResumoFluxoCaixa }) {
  const { data: resumo = initialData } = useFluxoCaixa();
  const sugerirResumo = useSugerirResumoFinanceiro();

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Fluxo de Caixa</h1>
          <p className="text-muted-foreground">Entradas e saídas geradas pela baixa de contas</p>
        </div>
        <ResumoIaDialog
          titulo="Resumo do período com IA"
          descricao="Análise do fluxo de caixa e das contas a pagar/receber atuais — só leitura, nada é alterado."
          onGerar={() => sugerirResumo.mutateAsync({})}
        />
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-muted-foreground text-sm font-normal">Entradas</CardTitle>
          </CardHeader>
          <CardContent className="text-xl font-semibold text-emerald-600">
            {formatCentavos(resumo.entradasCentavos)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-muted-foreground text-sm font-normal">Saídas</CardTitle>
          </CardHeader>
          <CardContent className="text-xl font-semibold text-red-600">
            {formatCentavos(resumo.saidasCentavos)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-muted-foreground text-sm font-normal">Saldo</CardTitle>
          </CardHeader>
          <CardContent className="text-xl font-semibold">{formatCentavos(resumo.saldoCentavos)}</CardContent>
        </Card>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Data</TableHead>
            <TableHead>Descrição</TableHead>
            <TableHead>Tipo</TableHead>
            <TableHead className="text-right">Valor</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {resumo.lancamentos.map((l) => (
            <TableRow key={l.id}>
              <TableCell>{new Date(l.data).toLocaleDateString("pt-BR")}</TableCell>
              <TableCell className="font-medium">{l.descricao}</TableCell>
              <TableCell>
                <Badge variant={l.tipo === "ENTRADA" ? "default" : "destructive"}>
                  {l.tipo === "ENTRADA" ? "Entrada" : "Saída"}
                </Badge>
              </TableCell>
              <TableCell className="text-right">
                {l.tipo === "SAIDA" ? "-" : ""}
                {formatCentavos(l.valorCentavos)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
