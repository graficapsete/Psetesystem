import { prisma } from "@/lib/prisma";

/**
 * Exportação completa dos dados da empresa em JSON — não inclui os arquivos
 * enviados (artes, imagens), só os registros do banco. Serve como um backup
 * que o próprio usuário consegue baixar quando quiser, sem depender de pedir
 * pra alguém mexer no banco.
 */
export async function exportarDadosEmpresa(empresaId: string) {
  const [
    empresa,
    clientes,
    funcionarios,
    insumos,
    maquinas,
    custosFixos,
    servicos,
    produtoTemplates,
    orcamentos,
    ordensProducao,
    fornecedores,
    contasPagar,
    contasReceber,
    lancamentosCaixa,
    leads,
    oportunidades,
    compras,
  ] = await Promise.all([
    prisma.empresa.findUnique({ where: { id: empresaId } }),
    prisma.cliente.findMany({ where: { empresaId }, include: { contatos: true, enderecos: true } }),
    prisma.funcionario.findMany({ where: { empresaId } }),
    prisma.insumo.findMany({ where: { empresaId } }),
    prisma.maquina.findMany({ where: { empresaId } }),
    prisma.custoFixo.findMany({ where: { empresaId } }),
    prisma.servicoProducao.findMany({ where: { empresaId } }),
    prisma.produtoTemplate.findMany({
      where: { empresaId },
      include: { composicaoInsumos: true, composicaoServicos: true },
    }),
    prisma.orcamento.findMany({
      where: { empresaId },
      include: { itens: true, comissionados: true, custosAdicionais: true },
    }),
    prisma.ordemProducao.findMany({ where: { empresaId }, include: { etapas: true, responsaveis: true } }),
    prisma.fornecedor.findMany({ where: { empresaId } }),
    prisma.contaPagar.findMany({ where: { empresaId } }),
    prisma.contaReceber.findMany({ where: { empresaId } }),
    prisma.lancamentoCaixa.findMany({ where: { empresaId } }),
    prisma.lead.findMany({ where: { empresaId } }),
    prisma.oportunidade.findMany({ where: { empresaId } }),
    prisma.compra.findMany({ where: { empresaId }, include: { itens: true } }),
  ]);

  return {
    exportadoEm: new Date().toISOString(),
    versao: 1,
    empresa,
    clientes,
    funcionarios,
    insumos,
    maquinas,
    custosFixos,
    servicos,
    produtoTemplates,
    orcamentos,
    ordensProducao,
    fornecedores,
    contasPagar,
    contasReceber,
    lancamentosCaixa,
    leads,
    oportunidades,
    compras,
  };
}
