import { randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import { dispararAutomacao } from "@/server/services/whatsapp.service";
import { chamarOpenAITexto, paraOpenAIConfig } from "@/server/services/openai.service";

/**
 * Materiais com largura de bobina cadastrada usados pelos itens de um orçamento —
 * usado para pré-selecionar o material ao linkar o botão "Otimizar mídias" (na OS)
 * com o módulo de Bobinas. Reusado pela rota GET e pela page.tsx server component
 * para não duplicar a lógica de dedupe entre os dois.
 */
export function materiaisBobinaDoOrcamento(
  itens: {
    produtoTemplate: {
      composicaoInsumos: { insumo: { id: string; nome: string; larguraBobinaMetros: number | null } }[];
    } | null;
  }[],
): { id: string; nome: string }[] {
  return Array.from(
    new Map(
      itens
        .flatMap((i) => i.produtoTemplate?.composicaoInsumos ?? [])
        .map((ci) => ci.insumo)
        .filter((insumo) => insumo.larguraBobinaMetros != null)
        .map((insumo) => [insumo.id, { id: insumo.id, nome: insumo.nome }] as const),
    ).values(),
  );
}

export async function getQuadroPCP(empresaId: string) {
  const board = await prisma.kanbanBoard.findFirst({
    where: { empresaId, tipo: "PCP" },
    include: {
      colunas: { orderBy: { ordem: "asc" } },
      ordensProducao: {
        include: {
          orcamento: {
            include: {
              cliente: { select: { nome: true } },
              formaPagamentoRef: { select: { nome: true } },
              itens: { include: { produtoTemplate: { select: { nome: true, categoria: true } } } },
            },
          },
          responsaveis: { include: { funcionario: { select: { id: true, nome: true } } } },
          // capa do card no quadro: primeira imagem de arte enviada para a OS, se houver
          arquivos: {
            where: { mimeType: { startsWith: "image/" } },
            orderBy: { criadoEm: "asc" },
            take: 1,
            select: { id: true },
          },
        },
        orderBy: { posicao: "asc" },
      },
    },
  });
  return board;
}

async function getBoardPCP(empresaId: string) {
  const board = await prisma.kanbanBoard.findFirst({ where: { empresaId, tipo: "PCP" } });
  if (!board) throw new Error("Quadro PCP não encontrado");
  return board;
}

export async function criarColuna(
  empresaId: string,
  data: { nome: string; cor?: string | null; wipLimit?: number | null },
) {
  const board = await getBoardPCP(empresaId);
  const ultima = await prisma.kanbanColuna.findFirst({
    where: { boardId: board.id },
    orderBy: { ordem: "desc" },
  });
  return prisma.kanbanColuna.create({
    data: {
      boardId: board.id,
      nome: data.nome,
      cor: data.cor || null,
      wipLimit: data.wipLimit ?? null,
      ordem: (ultima?.ordem ?? -1) + 1,
    },
  });
}

async function getColunaValidada(empresaId: string, colunaId: string) {
  const coluna = await prisma.kanbanColuna.findFirst({
    where: { id: colunaId, board: { empresaId, tipo: "PCP" } },
  });
  if (!coluna) throw new Error("Coluna não encontrada");
  return coluna;
}

export async function atualizarColuna(
  empresaId: string,
  colunaId: string,
  data: { nome?: string; cor?: string | null; wipLimit?: number | null },
) {
  await getColunaValidada(empresaId, colunaId);
  return prisma.kanbanColuna.update({
    where: { id: colunaId },
    data: {
      ...(data.nome !== undefined && { nome: data.nome }),
      ...(data.cor !== undefined && { cor: data.cor || null }),
      ...(data.wipLimit !== undefined && { wipLimit: data.wipLimit }),
    },
  });
}

export async function excluirColuna(empresaId: string, colunaId: string) {
  const coluna = await getColunaValidada(empresaId, colunaId);

  const totalColunas = await prisma.kanbanColuna.count({ where: { boardId: coluna.boardId } });
  if (totalColunas <= 1) throw new Error("O quadro precisa ter ao menos uma coluna");

  const totalCards = await prisma.ordemProducao.count({ where: { colunaId } });
  if (totalCards > 0) {
    throw new Error(`Mova as ${totalCards} ordem(ns) desta coluna para outra antes de excluí-la`);
  }

  return prisma.kanbanColuna.delete({ where: { id: colunaId } });
}

export async function moverOrdemProducao(
  empresaId: string,
  ordemId: string,
  colunaId: string,
  posicao: number,
  origin?: string,
) {
  const ordem = await prisma.ordemProducao.findFirst({ where: { id: ordemId, empresaId } });
  if (!ordem) throw new Error("Ordem de produção não encontrada");

  const coluna = await prisma.kanbanColuna.findFirst({
    where: { id: colunaId, board: { empresaId, tipo: "PCP" } },
  });
  if (!coluna) throw new Error("Coluna não encontrada");

  const vaiConcluirAgora = !ordem.concluidoEm && coluna.nome.toLowerCase().includes("entregue");

  const atualizada = await prisma.ordemProducao.update({
    where: { id: ordemId },
    data: {
      colunaId,
      posicao,
      concluidoEm: vaiConcluirAgora ? new Date() : ordem.concluidoEm,
    },
  });

  if (vaiConcluirAgora) {
    const orcamento = await prisma.orcamento.findUnique({
      where: { id: ordem.orcamentoId },
      select: {
        numero: true,
        cliente: { select: { nome: true, telefone: true, celular: true } },
      },
    });
    if (orcamento) {
      const link = origin ? `${origin}/os/${await gerarLinkPublicoOrdemProducao(empresaId, ordemId)}` : "";
      await dispararAutomacao(empresaId, "OP_CONCLUIDA", orcamento.cliente.celular || orcamento.cliente.telefone, {
        cliente: orcamento.cliente.nome,
        numero: String(orcamento.numero),
        link,
      });
    }
  }

  return atualizada;
}

export function getOrdemProducao(empresaId: string, id: string) {
  return prisma.ordemProducao.findFirst({
    where: { id, empresaId },
    include: {
      coluna: { select: { id: true, nome: true, cor: true } },
      board: { select: { colunas: { orderBy: { ordem: "asc" }, select: { id: true, nome: true, cor: true, ordem: true } } } },
      orcamento: {
        include: {
          cliente: { select: { nome: true, telefone: true } },
          formaPagamentoRef: { select: { nome: true } },
          itens: {
            include: {
              produtoTemplate: {
                include: {
                  composicaoInsumos: {
                    include: { insumo: { select: { id: true, nome: true, larguraBobinaMetros: true } } },
                  },
                },
              },
            },
          },
        },
      },
      etapas: {
        orderBy: { ordem: "asc" },
        include: {
          apontamentos: {
            orderBy: { inicio: "asc" },
            include: { funcionario: { select: { id: true, nome: true } } },
          },
        },
      },
      responsaveis: { include: { funcionario: { select: { id: true, nome: true } } } },
      arquivos: {
        orderBy: { criadoEm: "desc" },
        include: { enviadoPor: { select: { id: true, nome: true } } },
      },
    },
  });
}

/**
 * Compara o custo/margem planejados na cotação com o que foi de fato gasto —
 * material realmente consumido (registrado manualmente pela produção) e mão
 * de obra escalada pela razão entre horas reais apontadas e horas
 * planejadas nas etapas. Retorna null quando ainda não há nenhum consumo
 * registrado — nesse caso não existe "realizado" ainda, só o planejado.
 * Máquina e consumíveis (tinta) mantêm o valor planejado, já que não há
 * apontamento de horas de máquina nem de tinta consumida separadamente.
 */
export async function getMargemRealizadaOrdemProducao(empresaId: string, id: string) {
  const [ordem, consumo] = await Promise.all([
    prisma.ordemProducao.findFirst({
      where: { id, empresaId },
      select: {
        orcamento: {
          select: {
            totalCentavos: true,
            overheadPercentual: true,
            itens: {
              select: {
                custoMateriaisCentavos: true,
                custoMaoDeObraCentavos: true,
                custoMaquinaCentavos: true,
                custoConsumiveisCentavos: true,
                custoTotalCentavos: true,
              },
            },
          },
        },
        etapas: {
          select: {
            tempoPlanejadoMinutos: true,
            apontamentos: { select: { inicio: true, fim: true } },
          },
        },
      },
    }),
    prisma.estoqueMovimentacao.findMany({
      where: { empresaId, motivo: "CONSUMO_PRODUCAO", referenciaId: id },
      select: { quantidade: true, insumo: { select: { custoUnitarioCentavos: true } } },
    }),
  ]);
  if (!ordem?.orcamento || consumo.length === 0) return null;

  const custoMaoDeObraPlanejadoCentavos = ordem.orcamento.itens.reduce((s, i) => s + i.custoMaoDeObraCentavos, 0);
  const custoMaquinaPlanejadoCentavos = ordem.orcamento.itens.reduce((s, i) => s + i.custoMaquinaCentavos, 0);
  const custoConsumiveisPlanejadoCentavos = ordem.orcamento.itens.reduce(
    (s, i) => s + i.custoConsumiveisCentavos,
    0,
  );
  const custoTotalPlanejadoCentavos = ordem.orcamento.itens.reduce((s, i) => s + i.custoTotalCentavos, 0);

  const custoMaterialRealCentavos = Math.round(
    consumo.reduce((s, m) => s + m.quantidade * m.insumo.custoUnitarioCentavos, 0),
  );

  let minutosPlanejados = 0;
  let minutosReais = 0;
  for (const etapa of ordem.etapas) {
    minutosPlanejados += etapa.tempoPlanejadoMinutos ?? 0;
    for (const ap of etapa.apontamentos) {
      if (ap.fim) minutosReais += (ap.fim.getTime() - ap.inicio.getTime()) / 60000;
    }
  }
  const fatorHoras = minutosPlanejados > 0 && minutosReais > 0 ? minutosReais / minutosPlanejados : 1;
  const custoMaoDeObraRealCentavos = Math.round(custoMaoDeObraPlanejadoCentavos * fatorHoras);

  const custoDiretoRealCentavos =
    custoMaterialRealCentavos +
    custoMaoDeObraRealCentavos +
    custoMaquinaPlanejadoCentavos +
    custoConsumiveisPlanejadoCentavos;
  const custoTotalRealCentavos = Math.round(custoDiretoRealCentavos * (1 + ordem.orcamento.overheadPercentual));

  const totalCentavos = ordem.orcamento.totalCentavos;
  const margemPlanejadaPercentual = totalCentavos > 0 ? 1 - custoTotalPlanejadoCentavos / totalCentavos : 0;
  const margemRealPercentual = totalCentavos > 0 ? 1 - custoTotalRealCentavos / totalCentavos : 0;

  return {
    custoTotalPlanejadoCentavos,
    custoTotalRealCentavos,
    margemPlanejadaPercentual,
    margemRealPercentual,
    minutosPlanejados,
    minutosReais: Math.round(minutosReais),
  };
}

export function getOrdemProducaoParaPdf(empresaId: string, id: string) {
  return prisma.ordemProducao.findFirst({
    where: { id, empresaId },
    include: {
      empresa: { select: { nomeFantasia: true, cnpj: true, telefone: true } },
      coluna: { select: { nome: true } },
      orcamento: {
        select: {
          cliente: { select: { nome: true, telefone: true } },
          enderecoEntrega: {
            select: { logradouro: true, numero: true, bairro: true, cidade: true, uf: true },
          },
          itens: {
            select: {
              descricao: true,
              quantidade: true,
              largura: true,
              altura: true,
              areaM2: true,
              precoUnitarioCentavos: true,
              precoTotalCentavos: true,
            },
          },
          totalCentavos: true,
          formaPagamentoRef: { select: { nome: true } },
          condicoesPagamento: true,
        },
      },
      etapas: { orderBy: { ordem: "asc" }, select: { descricao: true, concluida: true } },
      responsaveis: { include: { funcionario: { select: { nome: true } } } },
    },
  });
}

export async function gerarLinkPublicoOrdemProducao(empresaId: string, id: string): Promise<string> {
  const ordem = await prisma.ordemProducao.findFirst({ where: { id, empresaId } });
  if (!ordem) throw new Error("Ordem de produção não encontrada");
  if (ordem.linkPublicoToken) return ordem.linkPublicoToken;

  const token = randomBytes(24).toString("base64url");
  await prisma.ordemProducao.update({ where: { id }, data: { linkPublicoToken: token } });
  return token;
}

/** Usado pela página pública de troca de status via QR code — sem sessão. */
export function getOrdemProducaoPorTokenPublico(token: string) {
  return prisma.ordemProducao.findUnique({
    where: { linkPublicoToken: token },
    include: {
      empresa: { select: { nomeFantasia: true } },
      coluna: { select: { id: true, nome: true } },
      board: { select: { colunas: { orderBy: { ordem: "asc" }, select: { id: true, nome: true } } } },
      orcamento: { select: { numero: true, cliente: { select: { nome: true } } } },
    },
  });
}

/** Muda a coluna de uma OP a partir do token público, sem exigir sessão de usuário. */
export async function atualizarStatusPorTokenPublico(token: string, colunaId: string, origin?: string) {
  const ordem = await prisma.ordemProducao.findUnique({ where: { linkPublicoToken: token } });
  if (!ordem) throw new Error("Ordem de produção não encontrada");
  // sempre entra no fim da coluna de destino, igual ao que o drag-and-drop do quadro faz
  const posicao = await prisma.ordemProducao.count({ where: { colunaId } });
  return moverOrdemProducao(ordem.empresaId, ordem.id, colunaId, posicao, origin);
}

export async function atribuirResponsavel(empresaId: string, ordemId: string, funcionarioId: string) {
  const ordem = await prisma.ordemProducao.findFirst({ where: { id: ordemId, empresaId } });
  if (!ordem) throw new Error("Ordem de produção não encontrada");

  return prisma.ordemProducaoResponsavel.upsert({
    where: { ordemProducaoId_funcionarioId: { ordemProducaoId: ordemId, funcionarioId } },
    create: { ordemProducaoId: ordemId, funcionarioId },
    update: {},
  });
}

export async function removerResponsavel(empresaId: string, ordemId: string, funcionarioId: string) {
  const ordem = await prisma.ordemProducao.findFirst({ where: { id: ordemId, empresaId } });
  if (!ordem) throw new Error("Ordem de produção não encontrada");

  return prisma.ordemProducaoResponsavel.delete({
    where: { ordemProducaoId_funcionarioId: { ordemProducaoId: ordemId, funcionarioId } },
  });
}

export async function getFuncionarioIdDoUsuario(empresaId: string, usuarioId: string) {
  const funcionario = await prisma.funcionario.findFirst({
    where: { empresaId, usuarioId },
    select: { id: true },
  });
  return funcionario?.id ?? null;
}

async function proximaOrdemEtapa(ordemProducaoId: string): Promise<number> {
  const ultima = await prisma.ordemProducaoEtapa.findFirst({
    where: { ordemProducaoId },
    orderBy: { ordem: "desc" },
    select: { ordem: true },
  });
  return (ultima?.ordem ?? 0) + 1;
}

export async function criarEtapa(
  empresaId: string,
  ordemId: string,
  data: { descricao: string; tempoPlanejadoMinutos?: number | null },
) {
  const ordem = await prisma.ordemProducao.findFirst({ where: { id: ordemId, empresaId } });
  if (!ordem) throw new Error("Ordem de produção não encontrada");

  return prisma.ordemProducaoEtapa.create({
    data: {
      ordemProducaoId: ordemId,
      descricao: data.descricao,
      tempoPlanejadoMinutos: data.tempoPlanejadoMinutos ?? null,
      ordem: await proximaOrdemEtapa(ordemId),
    },
  });
}

async function getEtapaValidada(empresaId: string, ordemId: string, etapaId: string) {
  const etapa = await prisma.ordemProducaoEtapa.findFirst({
    where: { id: etapaId, ordemProducaoId: ordemId, ordemProducao: { empresaId } },
  });
  if (!etapa) throw new Error("Etapa não encontrada");
  return etapa;
}

export async function iniciarApontamento(
  empresaId: string,
  ordemId: string,
  etapaId: string,
  funcionarioId: string | null,
) {
  const etapa = await getEtapaValidada(empresaId, ordemId, etapaId);
  if (etapa.concluida) throw new Error("Esta etapa já foi concluída");

  const emAndamento = await prisma.apontamentoProducao.findFirst({
    where: { etapaId, fim: null },
  });
  if (emAndamento) throw new Error("Já existe um apontamento em andamento para esta etapa");

  return prisma.apontamentoProducao.create({
    data: { etapaId, funcionarioId },
  });
}

export async function pararApontamento(empresaId: string, ordemId: string, etapaId: string) {
  await getEtapaValidada(empresaId, ordemId, etapaId);

  const emAndamento = await prisma.apontamentoProducao.findFirst({
    where: { etapaId, fim: null },
  });
  if (!emAndamento) throw new Error("Nenhum apontamento em andamento para esta etapa");

  return prisma.apontamentoProducao.update({
    where: { id: emAndamento.id },
    data: { fim: new Date() },
  });
}

export async function concluirEtapa(empresaId: string, ordemId: string, etapaId: string) {
  await getEtapaValidada(empresaId, ordemId, etapaId);

  return prisma.$transaction(async (tx) => {
    await tx.apontamentoProducao.updateMany({
      where: { etapaId, fim: null },
      data: { fim: new Date() },
    });
    return tx.ordemProducaoEtapa.update({
      where: { id: etapaId },
      data: { concluida: true, concluidaEm: new Date() },
    });
  });
}

export async function reabrirEtapa(empresaId: string, ordemId: string, etapaId: string) {
  await getEtapaValidada(empresaId, ordemId, etapaId);

  return prisma.ordemProducaoEtapa.update({
    where: { id: etapaId },
    data: { concluida: false, concluidaEm: null },
  });
}

// ============ RESUMO DE RISCOS COM IA ============

const DIAS_PRAZO_PROXIMO = 7;

/**
 * Monta um resumo estruturado do quadro PCP em código puro (garante que os números batem
 * com o banco) e pede à IA um texto corrido de riscos/gargalos a partir dele. Só leitura —
 * nada é gravado no banco.
 */
export async function sugerirResumoRiscosPCP(empresaId: string): Promise<{ resumo: string } | { erro: string }> {
  const board = await getQuadroPCP(empresaId);
  if (!board) return { erro: "Quadro PCP não encontrado." };
  if (board.ordensProducao.length === 0) return { erro: "Não há ordens de produção no quadro ainda." };

  const config = await paraOpenAIConfig(empresaId);
  if (!config) return { erro: "Assistência de IA não configurada." };

  const agora = new Date();
  const limitePrazoProximo = new Date(agora.getTime() + DIAS_PRAZO_PROXIMO * 24 * 60 * 60 * 1000);
  const primeiraColunaId = board.colunas[0]?.id;

  const linhas: string[] = [];
  for (const coluna of board.colunas) {
    const osDaColuna = board.ordensProducao.filter((os) => os.colunaId === coluna.id);
    linhas.push(`Coluna "${coluna.nome}": ${osDaColuna.length} ordem(ns) de produção.`);
  }

  const osComRisco = board.ordensProducao.filter(
    (os) => os.colunaId === primeiraColunaId && os.prazoEntrega && os.prazoEntrega <= limitePrazoProximo,
  );
  if (osComRisco.length > 0) {
    linhas.push("\nOrdens com prazo de entrega nos próximos 7 dias e ainda na coluna inicial (risco de atraso):");
    for (const os of osComRisco) {
      linhas.push(
        `- OS #${os.numero}, cliente ${os.orcamento.cliente.nome}, prazo ${os.prazoEntrega?.toLocaleDateString("pt-BR")}, prioridade ${os.prioridade}.`,
      );
    }
  }

  const distribuicaoPrioridade: Record<string, number> = {};
  for (const os of board.ordensProducao) {
    distribuicaoPrioridade[os.prioridade] = (distribuicaoPrioridade[os.prioridade] ?? 0) + 1;
  }
  linhas.push(
    "\nDistribuição por prioridade: " +
      Object.entries(distribuicaoPrioridade)
        .map(([p, qtd]) => `${p}: ${qtd}`)
        .join(", "),
  );

  const resultado = await chamarOpenAITexto(config, {
    systemPrompt:
      "Você é um analista de produção de uma empresa de comunicação visual. Recebe um resumo estruturado " +
      "do quadro de produção (Kanban) e escreve um texto curto (3-6 frases), direto, em português, apontando " +
      "riscos de atraso e gargalos reais — não repita os números crus, interprete-os. Se não houver risco " +
      "aparente, diga isso claramente em vez de inventar um problema.",
    userPrompt: linhas.join("\n"),
  });

  if (!resultado.success || !resultado.data) {
    return { erro: resultado.error ?? "Não foi possível gerar o resumo." };
  }
  return { resumo: resultado.data };
}
