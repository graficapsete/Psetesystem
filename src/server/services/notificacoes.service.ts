import { prisma } from "@/lib/prisma";
import { formatCentavos } from "@/lib/utils";
import type { PapelUsuario } from "@/generated/prisma/enums";

export interface Alerta {
  id: string;
  tipo: "CONTA_ATRASADA" | "CONTA_VENCENDO" | "OS_ATRASADA" | "ORCAMENTO_PARADO" | "ESTOQUE_BAIXO";
  tone: "danger" | "warning";
  titulo: string;
  descricao: string;
  href: string;
  quando: Date;
}

/**
 * Alertas computados na hora a partir de dados que já existem (contas,
 * ordens de produção, orçamentos, estoque) — sem tabela própria nem job em
 * background. Filtrado por papel: cada função só vê o que é relevante para
 * o próprio trabalho; ADMIN vê tudo.
 */
export async function listAlertas(empresaId: string, papel: PapelUsuario): Promise<Alerta[]> {
  const agora = new Date();
  const em3Dias = new Date(agora.getTime() + 3 * 24 * 60 * 60 * 1000);
  const ha7Dias = new Date(agora.getTime() - 7 * 24 * 60 * 60 * 1000);

  const verFinanceiro = papel === "ADMIN" || papel === "FINANCEIRO";
  const verProducao = papel === "ADMIN" || papel === "PRODUCAO";
  const verVendas = papel === "ADMIN" || papel === "VENDEDOR";

  const [contasPagar, contasReceber, osAtrasadas, orcamentosParados, materiaisTodos] = await Promise.all([
    verFinanceiro
      ? prisma.contaPagar.findMany({
          where: { empresaId, status: "PENDENTE", dataVencimento: { lte: em3Dias } },
          orderBy: { dataVencimento: "asc" },
          take: 20,
        })
      : Promise.resolve([]),
    verFinanceiro
      ? prisma.contaReceber.findMany({
          where: { empresaId, status: "PENDENTE", dataVencimento: { lte: em3Dias } },
          orderBy: { dataVencimento: "asc" },
          take: 20,
          include: { cliente: { select: { nome: true } } },
        })
      : Promise.resolve([]),
    verProducao
      ? prisma.ordemProducao.findMany({
          where: { empresaId, concluidoEm: null, prazoEntrega: { lt: agora } },
          include: { orcamento: { select: { cliente: { select: { nome: true } } } } },
          take: 20,
        })
      : Promise.resolve([]),
    verVendas
      ? prisma.orcamento.findMany({
          where: { empresaId, status: { in: ["RASCUNHO", "ENVIADO"] }, criadoEm: { lte: ha7Dias } },
          include: { cliente: { select: { nome: true } } },
          take: 20,
        })
      : Promise.resolve([]),
    verProducao
      ? prisma.insumo.findMany({
          where: { empresaId, ativo: true, estoqueAtual: { not: null }, estoqueMinimo: { not: null } },
          select: { id: true, nome: true, estoqueAtual: true, estoqueMinimo: true, unidadeMedida: true },
        })
      : Promise.resolve([]),
  ]);

  const alertas: Alerta[] = [];

  for (const c of contasPagar) {
    const atrasada = c.dataVencimento < agora;
    alertas.push({
      id: `cp-${c.id}`,
      tipo: atrasada ? "CONTA_ATRASADA" : "CONTA_VENCENDO",
      tone: atrasada ? "danger" : "warning",
      titulo: atrasada ? "Conta a pagar atrasada" : "Conta a pagar vencendo",
      descricao: `${c.descricao} — ${formatCentavos(c.valorCentavos)} — vence ${c.dataVencimento.toLocaleDateString("pt-BR")}`,
      href: "/financeiro/contas-a-pagar",
      quando: c.dataVencimento,
    });
  }

  for (const c of contasReceber) {
    const atrasada = c.dataVencimento < agora;
    alertas.push({
      id: `cr-${c.id}`,
      tipo: atrasada ? "CONTA_ATRASADA" : "CONTA_VENCENDO",
      tone: atrasada ? "danger" : "warning",
      titulo: atrasada ? "Conta a receber atrasada" : "Conta a receber vencendo",
      descricao: `${c.cliente.nome} — ${formatCentavos(c.valorCentavos)} — vence ${c.dataVencimento.toLocaleDateString("pt-BR")}`,
      href: "/financeiro/contas-a-receber",
      quando: c.dataVencimento,
    });
  }

  for (const os of osAtrasadas) {
    alertas.push({
      id: `os-${os.id}`,
      tipo: "OS_ATRASADA",
      tone: "danger",
      titulo: "Ordem de produção atrasada",
      descricao: `OP #${os.numero} — ${os.orcamento.cliente.nome} — prazo era ${os.prazoEntrega!.toLocaleDateString("pt-BR")}`,
      href: `/pcp/ordens/${os.id}`,
      quando: os.prazoEntrega!,
    });
  }

  for (const o of orcamentosParados) {
    alertas.push({
      id: `orc-${o.id}`,
      tipo: "ORCAMENTO_PARADO",
      tone: "warning",
      titulo: "Orçamento parado há mais de 7 dias",
      descricao: `#${o.numero} — ${o.cliente.nome} — criado em ${o.criadoEm.toLocaleDateString("pt-BR")}`,
      href: `/orcamentos/${o.id}`,
      quando: o.criadoEm,
    });
  }

  for (const m of materiaisTodos) {
    if (m.estoqueAtual! >= m.estoqueMinimo!) continue;
    alertas.push({
      id: `est-${m.id}`,
      tipo: "ESTOQUE_BAIXO",
      tone: "warning",
      titulo: "Estoque abaixo do mínimo",
      descricao: `${m.nome} — ${m.estoqueAtual} ${m.unidadeMedida} (mínimo ${m.estoqueMinimo})`,
      href: "/precificacao/materiais",
      quando: agora,
    });
  }

  alertas.sort((a, b) => {
    if (a.tone !== b.tone) return a.tone === "danger" ? -1 : 1;
    return a.quando.getTime() - b.quando.getTime();
  });

  return alertas;
}
