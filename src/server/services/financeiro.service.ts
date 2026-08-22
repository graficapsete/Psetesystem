import { prisma } from "@/lib/prisma";
import type {
  FornecedorInput,
  ContaPagarInput,
  ContaReceberInput,
  FormaPagamentoInput,
} from "@/lib/validators/financeiro.schema";
import { chamarOpenAITexto, paraOpenAIConfig } from "@/server/services/openai.service";
import { formatCentavos } from "@/lib/utils";

// ============ FORMAS DE PAGAMENTO ============

export function listFormasPagamento(empresaId: string) {
  return prisma.formaPagamento.findMany({ where: { empresaId }, orderBy: { nome: "asc" } });
}

export function createFormaPagamento(empresaId: string, data: FormaPagamentoInput) {
  return prisma.formaPagamento.create({ data: { empresaId, ...data } });
}

export function updateFormaPagamento(empresaId: string, id: string, data: FormaPagamentoInput) {
  return prisma.formaPagamento.update({ where: { id, empresaId }, data });
}

export function setFormaPagamentoAtiva(empresaId: string, id: string, ativo: boolean) {
  return prisma.formaPagamento.update({ where: { id, empresaId }, data: { ativo } });
}

// ============ FORNECEDORES ============

export function listFornecedores(empresaId: string) {
  return prisma.fornecedor.findMany({ where: { empresaId }, orderBy: { nome: "asc" } });
}

export function createFornecedor(empresaId: string, data: FornecedorInput) {
  return prisma.fornecedor.create({
    data: {
      empresaId,
      nome: data.nome,
      documento: data.documento || null,
      telefone: data.telefone || null,
      email: data.email || null,
    },
  });
}

export function updateFornecedor(empresaId: string, id: string, data: FornecedorInput) {
  return prisma.fornecedor.update({
    where: { id, empresaId },
    data: {
      nome: data.nome,
      documento: data.documento || null,
      telefone: data.telefone || null,
      email: data.email || null,
    },
  });
}

export function setFornecedorAtivo(empresaId: string, id: string, ativo: boolean) {
  return prisma.fornecedor.update({ where: { id, empresaId }, data: { ativo } });
}

// ============ CONTAS A PAGAR ============

export function listContasPagar(empresaId: string) {
  return prisma.contaPagar.findMany({
    where: { empresaId },
    include: { fornecedor: { select: { nome: true } } },
    orderBy: { dataVencimento: "asc" },
  });
}

export function createContaPagar(empresaId: string, data: ContaPagarInput) {
  return prisma.contaPagar.create({
    data: {
      empresaId,
      fornecedorId: data.fornecedorId || null,
      descricao: data.descricao,
      categoria: data.categoria || null,
      valorCentavos: data.valorCentavos,
      dataVencimento: new Date(data.dataVencimento),
      recorrente: data.recorrente,
    },
  });
}

export async function marcarContaPagarPaga(empresaId: string, id: string, dataMovimento?: Date) {
  const data = dataMovimento ?? new Date();
  return prisma.$transaction(async (tx) => {
    const conta = await tx.contaPagar.findFirst({ where: { id, empresaId } });
    if (!conta) throw new Error("Conta a pagar não encontrada");
    if (conta.status === "PAGO") throw new Error("Conta já está paga");

    const atualizada = await tx.contaPagar.update({
      where: { id },
      data: { status: "PAGO", dataPagamento: data },
    });

    await tx.lancamentoCaixa.create({
      data: {
        empresaId,
        tipo: "SAIDA",
        descricao: conta.descricao,
        valorCentavos: conta.valorCentavos,
        data,
        origem: "CONTA_PAGAR",
        referenciaId: conta.id,
      },
    });

    return atualizada;
  });
}

// ============ CONTAS A RECEBER ============

export function listContasReceber(empresaId: string) {
  return prisma.contaReceber.findMany({
    where: { empresaId },
    include: { cliente: { select: { nome: true } } },
    orderBy: { dataVencimento: "asc" },
  });
}

export function createContaReceber(empresaId: string, data: ContaReceberInput) {
  return prisma.contaReceber.create({
    data: {
      empresaId,
      clienteId: data.clienteId,
      descricao: data.descricao,
      valorCentavos: data.valorCentavos,
      dataVencimento: new Date(data.dataVencimento),
    },
  });
}

export async function marcarContaReceberRecebida(empresaId: string, id: string, dataMovimento?: Date) {
  const data = dataMovimento ?? new Date();
  return prisma.$transaction(async (tx) => {
    const conta = await tx.contaReceber.findFirst({ where: { id, empresaId } });
    if (!conta) throw new Error("Conta a receber não encontrada");
    if (conta.status === "PAGO") throw new Error("Conta já foi recebida");

    const atualizada = await tx.contaReceber.update({
      where: { id },
      data: { status: "PAGO", dataRecebimento: data },
    });

    await tx.lancamentoCaixa.create({
      data: {
        empresaId,
        tipo: "ENTRADA",
        descricao: conta.descricao,
        valorCentavos: conta.valorCentavos,
        data,
        origem: "CONTA_RECEBER",
        referenciaId: conta.id,
      },
    });

    return atualizada;
  });
}

// ============ FLUXO DE CAIXA ============

export function listLancamentosCaixa(empresaId: string, dataInicio?: Date, dataFim?: Date) {
  return prisma.lancamentoCaixa.findMany({
    where: {
      empresaId,
      ...(dataInicio || dataFim
        ? { data: { gte: dataInicio, lte: dataFim } }
        : {}),
    },
    orderBy: { data: "desc" },
  });
}

export function createLancamentoCaixaManual(
  empresaId: string,
  data: { tipo: "ENTRADA" | "SAIDA"; descricao: string; valorCentavos: number; data: Date },
) {
  return prisma.lancamentoCaixa.create({
    data: {
      empresaId,
      tipo: data.tipo,
      descricao: data.descricao,
      valorCentavos: data.valorCentavos,
      data: data.data,
      origem: "MANUAL",
    },
  });
}

export async function resumoFluxoCaixa(empresaId: string, dataInicio?: Date, dataFim?: Date) {
  const lancamentos = await listLancamentosCaixa(empresaId, dataInicio, dataFim);
  const entradas = lancamentos.filter((l) => l.tipo === "ENTRADA").reduce((s, l) => s + l.valorCentavos, 0);
  const saidas = lancamentos.filter((l) => l.tipo === "SAIDA").reduce((s, l) => s + l.valorCentavos, 0);
  return { lancamentos, entradasCentavos: entradas, saidasCentavos: saidas, saldoCentavos: entradas - saidas };
}

// ============ RESUMO DE PERÍODO COM IA ============

/**
 * Monta um resumo estruturado do fluxo de caixa e das contas a pagar/receber em código puro
 * (garante que os números batem com o banco) e pede à IA um texto corrido do período. Só
 * leitura — nada é gravado no banco.
 */
export async function sugerirResumoFluxoCaixa(
  empresaId: string,
  dataInicio?: Date,
  dataFim?: Date,
): Promise<{ resumo: string } | { erro: string }> {
  const config = await paraOpenAIConfig(empresaId);
  if (!config) return { erro: "Assistência de IA não configurada." };

  const [resumo, contasPagar, contasReceber] = await Promise.all([
    resumoFluxoCaixa(empresaId, dataInicio, dataFim),
    listContasPagar(empresaId),
    listContasReceber(empresaId),
  ]);

  const pagarPendentes = contasPagar.filter((c) => c.status === "PENDENTE" || c.status === "ATRASADO");
  const pagarAtrasadas = contasPagar.filter((c) => c.status === "ATRASADO");
  const receberPendentes = contasReceber.filter((c) => c.status === "PENDENTE" || c.status === "ATRASADO");
  const receberAtrasadas = contasReceber.filter((c) => c.status === "ATRASADO");

  const totalPagarPendentes = pagarPendentes.reduce((s, c) => s + c.valorCentavos, 0);
  const totalReceberPendentes = receberPendentes.reduce((s, c) => s + c.valorCentavos, 0);

  const linhas: string[] = [
    dataInicio && dataFim
      ? `Período analisado: ${dataInicio.toLocaleDateString("pt-BR")} a ${dataFim.toLocaleDateString("pt-BR")}.`
      : "Período analisado: todos os lançamentos.",
    `Entradas: ${formatCentavos(resumo.entradasCentavos)}. Saídas: ${formatCentavos(resumo.saidasCentavos)}. Saldo: ${formatCentavos(resumo.saldoCentavos)}.`,
    `Contas a pagar pendentes: ${pagarPendentes.length}, totalizando ${formatCentavos(totalPagarPendentes)} (${pagarAtrasadas.length} já atrasada(s)).`,
    `Contas a receber pendentes: ${receberPendentes.length}, totalizando ${formatCentavos(totalReceberPendentes)} (${receberAtrasadas.length} já atrasada(s)).`,
  ];

  if (pagarAtrasadas.length > 0) {
    linhas.push(
      "Contas a pagar atrasadas: " +
        pagarAtrasadas
          .slice(0, 10)
          .map((c) => `${c.descricao} (${formatCentavos(c.valorCentavos)}, venceu ${c.dataVencimento.toLocaleDateString("pt-BR")})`)
          .join("; "),
    );
  }
  if (receberAtrasadas.length > 0) {
    linhas.push(
      "Contas a receber atrasadas: " +
        receberAtrasadas
          .slice(0, 10)
          .map((c) => `${c.cliente.nome} (${formatCentavos(c.valorCentavos)}, venceu ${c.dataVencimento.toLocaleDateString("pt-BR")})`)
          .join("; "),
    );
  }

  const resultado = await chamarOpenAITexto(config, {
    systemPrompt:
      "Você é um analista financeiro de uma pequena empresa de comunicação visual. Recebe um resumo " +
      "estruturado do fluxo de caixa e das contas a pagar/receber e escreve um texto curto (3-6 frases), " +
      "direto, em português, destacando o que precisa de atenção (atrasos, saldo apertado) — não repita os " +
      "números crus, interprete-os. Se estiver tudo em ordem, diga isso claramente em vez de inventar um problema.",
    userPrompt: linhas.join("\n"),
  });

  if (!resultado.success || !resultado.data) {
    return { erro: resultado.error ?? "Não foi possível gerar o resumo." };
  }
  return { resumo: resultado.data };
}
