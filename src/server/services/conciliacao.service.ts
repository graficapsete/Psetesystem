import { prisma } from "@/lib/prisma";
import type { OfxTransacao } from "@/lib/ofx-parser";

export interface SugestaoConciliacao {
  transacao: OfxTransacao;
  sugestao: {
    tipo: "CONTA_PAGAR" | "CONTA_RECEBER";
    id: string;
    descricao: string;
    valorCentavos: number;
    dataVencimento: string;
  } | null;
}

const TOLERANCIA_DIAS = 5;

/**
 * Casa cada transação do extrato OFX com uma conta a pagar/receber pendente de
 * mesmo valor (em centavos) e vencimento dentro de uma janela de alguns dias —
 * suficiente para o caso comum de pagamento antecipado ou atrasado em poucos dias.
 * Convenção OFX: valor negativo = débito/saída, positivo = crédito/entrada.
 */
export async function sugerirConciliacao(
  empresaId: string,
  transacoes: OfxTransacao[],
): Promise<SugestaoConciliacao[]> {
  const [contasPagar, contasReceber] = await Promise.all([
    prisma.contaPagar.findMany({ where: { empresaId, status: "PENDENTE" } }),
    prisma.contaReceber.findMany({ where: { empresaId, status: "PENDENTE" } }),
  ]);

  const usadas = new Set<string>();

  return transacoes.map((transacao) => {
    const dataTransacao = new Date(transacao.data).getTime();
    const ehSaida = transacao.valorCentavos < 0;
    const candidatos = ehSaida
      ? contasPagar.filter((c) => !usadas.has(`P-${c.id}`) && c.valorCentavos === Math.abs(transacao.valorCentavos))
      : contasReceber.filter((c) => !usadas.has(`R-${c.id}`) && c.valorCentavos === transacao.valorCentavos);

    let melhor: (typeof candidatos)[number] | null = null;
    let menorDiferenca = Infinity;
    for (const candidato of candidatos) {
      const diffDias = Math.abs((candidato.dataVencimento.getTime() - dataTransacao) / 86_400_000);
      if (diffDias <= TOLERANCIA_DIAS && diffDias < menorDiferenca) {
        melhor = candidato;
        menorDiferenca = diffDias;
      }
    }

    if (!melhor) return { transacao, sugestao: null };

    const tipo = ehSaida ? ("CONTA_PAGAR" as const) : ("CONTA_RECEBER" as const);
    usadas.add(`${ehSaida ? "P" : "R"}-${melhor.id}`);
    return {
      transacao,
      sugestao: {
        tipo,
        id: melhor.id,
        descricao: melhor.descricao,
        valorCentavos: melhor.valorCentavos,
        dataVencimento: melhor.dataVencimento.toISOString(),
      },
    };
  });
}
