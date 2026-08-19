"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { CategorizacaoCustos } from "@/lib/pricing/types";
import { formatCentavos } from "@/lib/utils";

const CATEGORIAS: { key: keyof CategorizacaoCustos; label: string; cor: string }[] = [
  { key: "materiaPrimaCentavos", label: "Matéria prima", cor: "#22c55e" },
  { key: "custoFixoCentavos", label: "Custo fixo", cor: "#a855f7" },
  { key: "maoDeObraCentavos", label: "Mão de obra", cor: "#f97316" },
  { key: "tarifasFinanceirasCentavos", label: "Tarifas financeiras", cor: "#94a3b8" },
  { key: "comissoesInternasCentavos", label: "Comissões internas", cor: "#ec4899" },
  { key: "comissoesExternasCentavos", label: "Comissões externas", cor: "#f472b6" },
  { key: "tributosCentavos", label: "Tributos", cor: "#ef4444" },
  { key: "terceirizadosCentavos", label: "Terceirizados", cor: "#0ea5e9" },
  { key: "descontoCentavos", label: "Descontos", cor: "#78350f" },
  { key: "margemLiquidaCentavos", label: "Margem líquida", cor: "#16a34a" },
];

export function ComposicaoCustosChart({
  categorizacao,
  totalCentavos,
}: {
  categorizacao: CategorizacaoCustos;
  totalCentavos: number;
}) {
  const linhas = CATEGORIAS.map((c) => ({
    ...c,
    valorCentavos: categorizacao[c.key],
    percentual: totalCentavos > 0 ? categorizacao[c.key] / totalCentavos : 0,
  }));
  const dadosGrafico = linhas.filter((l) => l.valorCentavos > 0);

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <div className="grid flex-1 gap-1.5">
        {linhas.map((linha) => (
          <div key={linha.key} className="flex items-center justify-between gap-3 text-sm">
            <span className="flex items-center gap-2">
              <span className="inline-block size-2.5 shrink-0 rounded-full" style={{ backgroundColor: linha.cor }} />
              {linha.label}
            </span>
            <span className="flex gap-3">
              <span className={linha.valorCentavos < 0 ? "text-destructive font-medium" : ""}>
                {formatCentavos(linha.valorCentavos)}
              </span>
              <span className="text-muted-foreground w-14 text-right">{(linha.percentual * 100).toFixed(2)}%</span>
            </span>
          </div>
        ))}
      </div>
      <div className="h-52 w-52 shrink-0 self-center">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={dadosGrafico}
              dataKey="valorCentavos"
              nameKey="label"
              innerRadius="55%"
              outerRadius="90%"
              paddingAngle={1}
            >
              {dadosGrafico.map((linha) => (
                <Cell key={linha.key} fill={linha.cor} />
              ))}
            </Pie>
            <Tooltip formatter={(valor) => formatCentavos(Number(valor))} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
