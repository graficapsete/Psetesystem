import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import { hashPassword } from "../src/lib/auth/password";
import { createEmpresa } from "../src/server/services/empresas.service";
import { createCliente, addContato, addEndereco } from "../src/server/services/clientes.service";
import {
  createInsumo,
  createMaquina,
  createCustoFixo,
  createServico,
  createProdutoTemplate,
  addComposicaoInsumo,
  addComposicaoServico,
} from "../src/server/services/precificacao.service";
import { createOrcamento, atualizarStatusOrcamento, converterEmOrdemProducao } from "../src/server/services/orcamentos.service";
import {
  createFornecedor,
  createContaPagar,
  marcarContaPagarPaga,
} from "../src/server/services/financeiro.service";
import { createLead } from "../src/server/services/crm.service";

async function main() {
  const emailAdmin = "admin@sistemapsete.com.br";
  const senhaAdmin = "admin123";

  let usuarioAdmin = await prisma.usuario.findUnique({ where: { email: emailAdmin } });
  if (!usuarioAdmin) {
    usuarioAdmin = await prisma.usuario.create({
      data: {
        nome: "Administrador",
        email: emailAdmin,
        senhaHash: await hashPassword(senhaAdmin),
      },
    });
    console.log(`Usuário admin criado: ${emailAdmin} / ${senhaAdmin}`);
  } else {
    console.log("Usuário admin já existia, reaproveitando.");
  }

  const empresaExistente = await prisma.empresa.findUnique({ where: { cnpj: "12345678000190" } });
  let empresa = empresaExistente;
  if (!empresa) {
    empresa = await createEmpresa(
      {
        razaoSocial: "Comunicação Visual Exemplo Ltda",
        nomeFantasia: "Exemplo Comunicação Visual",
        cnpj: "12345678000190",
        email: "contato@exemplo.com.br",
        telefone: "(11) 99999-0000",
        endereco: "Rua das Impressoras, 100 - São Paulo/SP",
      },
      usuarioAdmin.id,
    );
    console.log(`Empresa criada: ${empresa.nomeFantasia} (${empresa.cnpj})`);
  } else {
    console.log("Empresa exemplo já existia, reaproveitando.");
  }
  const empresaId = empresa.id;

  const funcionarioAdmin = await prisma.funcionario.findUnique({ where: { usuarioId: usuarioAdmin.id } });
  if (!funcionarioAdmin) {
    await prisma.funcionario.create({
      data: { empresaId, usuarioId: usuarioAdmin.id, nome: usuarioAdmin.nome, cargo: "Administrador" },
    });
  }

  // A partir daqui, só popula o catálogo/dados de exemplo se ainda não existirem
  // (evita duplicar ao rodar o seed mais de uma vez no mesmo banco).
  const jaTemCatalogo = (await prisma.insumo.count({ where: { empresaId } })) > 0;
  if (jaTemCatalogo) {
    console.log("Catálogo de exemplo já existia, pulando.");
    await imprimirResumo(empresaId, emailAdmin, senhaAdmin);
    return;
  }

  // ---------- Funcionários adicionais ----------
  const vendedora = await criarFuncionarioComLogin(empresaId, {
    nome: "Marina Vendas",
    email: "marina@exemplo.com.br",
    cargo: "Vendedora",
    papel: "VENDEDOR",
    percentualComissao: 5,
  });
  await criarFuncionarioComLogin(empresaId, {
    nome: "Carlos Produção",
    email: "carlos@exemplo.com.br",
    cargo: "Operador de produção",
    papel: "PRODUCAO",
  });
  await criarFuncionarioComLogin(empresaId, {
    nome: "Fernanda Financeiro",
    email: "fernanda@exemplo.com.br",
    cargo: "Analista financeiro",
    papel: "FINANCEIRO",
  });
  console.log("Funcionários adicionais criados (senha padrão: 123456)");

  // ---------- Clientes ----------
  const clientePadaria = await createCliente(empresaId, {
    tipoPessoa: "JURIDICA",
    nome: "Padaria Pão Dourado Ltda",
    documento: "11222333000144",
    telefone: "(11) 98888-1111",
    email: "contato@paodourado.com.br",
  });
  await addContato(empresaId, clientePadaria.id, { nome: "Ana Souza", cargo: "Gerente", telefone: "(11) 98888-1111", principal: true });
  await addEndereco(empresaId, clientePadaria.id, {
    tipo: "ENTREGA",
    logradouro: "Av. Brasil",
    numero: "500",
    cidade: "São Paulo",
    uf: "SP",
    cep: "01000-000",
  });

  const clienteOficina = await createCliente(empresaId, {
    tipoPessoa: "JURIDICA",
    nome: "Oficina Mecânica Rodas & Cia",
    documento: "22333444000155",
    telefone: "(11) 97777-2222",
  });

  const clientePessoaFisica = await createCliente(empresaId, {
    tipoPessoa: "FISICA",
    nome: "Roberto Almeida",
    documento: "12345678901",
    telefone: "(11) 96666-3333",
    email: "roberto.almeida@email.com",
  });

  console.log("Clientes criados");

  // ---------- Materiais ----------
  const lona440 = await createInsumo(empresaId, {
    nome: "Lona 440g",
    unidadeMedida: "M2",
    custoUnitarioCentavos: 1000,
    percentualPerda: 0.1,
  });
  const vinilBrilho = await createInsumo(empresaId, {
    nome: "Vinil Adesivo Brilho",
    unidadeMedida: "M2",
    custoUnitarioCentavos: 1800,
    percentualPerda: 0.15,
  });
  const chapaAcm = await createInsumo(empresaId, {
    nome: "Chapa ACM 3mm",
    unidadeMedida: "M2",
    custoUnitarioCentavos: 9000,
    percentualPerda: 0.05,
  });
  await createInsumo(empresaId, {
    nome: "Lona Backlight",
    unidadeMedida: "M2",
    custoUnitarioCentavos: 2200,
    percentualPerda: 0.1,
  });
  console.log("Materiais criados");

  // ---------- Máquinas ----------
  const impressora = await createMaquina(empresaId, {
    nome: "Impressora Solvente",
    valorAquisicaoCentavos: 2_400_000,
    vidaUtilMeses: 24,
    custoManutencaoMensalCentavos: 20_000,
    horasProdutivasMes: 160,
  });
  const plotter = await createMaquina(empresaId, {
    nome: "Plotter de Recorte",
    valorAquisicaoCentavos: 800_000,
    vidaUtilMeses: 36,
    custoManutencaoMensalCentavos: 8_000,
    horasProdutivasMes: 160,
  });
  const routerCnc = await createMaquina(empresaId, {
    nome: "Router CNC",
    valorAquisicaoCentavos: 3_600_000,
    vidaUtilMeses: 48,
    custoManutencaoMensalCentavos: 30_000,
    horasProdutivasMes: 140,
  });
  console.log("Máquinas criadas");

  // ---------- Custos fixos ----------
  await createCustoFixo(empresaId, { descricao: "Aluguel do galpão", categoria: "ALUGUEL", valorMensalCentavos: 350_000 });
  await createCustoFixo(empresaId, { descricao: "Energia elétrica", categoria: "ENERGIA", valorMensalCentavos: 120_000 });
  await createCustoFixo(empresaId, {
    descricao: "Salários administrativos",
    categoria: "SALARIOS_ADMIN",
    valorMensalCentavos: 800_000,
  });
  console.log("Custos fixos criados");

  // ---------- Serviços ----------
  const servicoImpressao = await createServico(empresaId, {
    nome: "Impressão Solvente",
    maquinaId: impressora.id,
    tempoPadraoMinutos: 2,
    unidadeReferencia: "POR_M2",
    custoMaoDeObraHoraCentavos: 3000,
  });
  const servicoRecorte = await createServico(empresaId, {
    nome: "Corte / Recorte",
    maquinaId: plotter.id,
    tempoPadraoMinutos: 1.5,
    unidadeReferencia: "POR_M2",
    custoMaoDeObraHoraCentavos: 2800,
  });
  const servicoRouter = await createServico(empresaId, {
    nome: "Corte em Router CNC",
    maquinaId: routerCnc.id,
    tempoPadraoMinutos: 5,
    unidadeReferencia: "POR_UNIDADE",
    custoMaoDeObraHoraCentavos: 3500,
  });
  const servicoInstalacao = await createServico(empresaId, {
    nome: "Instalação",
    tempoPadraoMinutos: 45,
    unidadeReferencia: "FIXO",
    custoMaoDeObraHoraCentavos: 4000,
  });
  console.log("Serviços criados");

  // ---------- Templates de produto ----------
  const bannerLona = await createProdutoTemplate(empresaId, {
    nome: "Banner Lona 440g",
    categoria: "Banners",
    unidadeBase: "M2",
    descricao: "Banner em lona 440g com acabamento em ilhós",
  });
  await addComposicaoInsumo(empresaId, bannerLona.id, { insumoId: lona440.id, quantidadePorUnidadeBase: 1 });
  await addComposicaoServico(empresaId, bannerLona.id, { servicoId: servicoImpressao.id, quantidadePorUnidadeBase: 2 });

  const adesivoRecortado = await createProdutoTemplate(empresaId, {
    nome: "Adesivo Recortado",
    categoria: "Adesivos",
    unidadeBase: "M2",
    descricao: "Adesivo vinil brilho recortado sob medida",
  });
  await addComposicaoInsumo(empresaId, adesivoRecortado.id, { insumoId: vinilBrilho.id, quantidadePorUnidadeBase: 1 });
  await addComposicaoServico(empresaId, adesivoRecortado.id, { servicoId: servicoRecorte.id, quantidadePorUnidadeBase: 1.5 });

  const letraCaixa = await createProdutoTemplate(empresaId, {
    nome: "Letra Caixa ACM",
    categoria: "Letreiros",
    unidadeBase: "UNIDADE",
    descricao: "Letra caixa em chapa ACM 3mm, com instalação",
  });
  await addComposicaoInsumo(empresaId, letraCaixa.id, { insumoId: chapaAcm.id, quantidadePorUnidadeBase: 0.3 });
  await addComposicaoServico(empresaId, letraCaixa.id, { servicoId: servicoRouter.id, quantidadePorUnidadeBase: 5 });
  await addComposicaoServico(empresaId, letraCaixa.id, { servicoId: servicoInstalacao.id, quantidadePorUnidadeBase: 30 });
  console.log("Templates de produto criados");

  // ---------- Orçamentos (usando o motor de precificação de verdade) ----------
  const configPadrao = {
    margemLucro: 0.3,
    impostoPercentual: 0.08,
    comissaoPercentual: 0.05,
    overheadPercentual: 0.1,
    tarifaFinanceiraPercentual: 0,
    descontoCentavos: 0,
    comissionados: [],
    custosAdicionais: [],
  };

  const orc1 = await createOrcamento(empresaId, {
    clienteId: clientePadaria.id,
    vendedorId: vendedora.id,
    validadeDias: 15,
    observacoes: "Banner para fachada da padaria",
    ...configPadrao,
    itens: [
      { produtoTemplateId: bannerLona.id, descricao: "Banner Lona 440g - Fachada", quantidade: 1, largura: 3, altura: 1.5 },
    ],
  }, "ADMIN");
  await atualizarStatusOrcamento(empresaId, orc1.id, "ENVIADO", "ADMIN");
  await atualizarStatusOrcamento(empresaId, orc1.id, "APROVADO", "ADMIN");
  await converterEmOrdemProducao(empresaId, orc1.id);

  const orc2 = await createOrcamento(empresaId, {
    clienteId: clienteOficina.id,
    vendedorId: vendedora.id,
    validadeDias: 15,
    observacoes: "Adesivos para vitrine",
    ...configPadrao,
    itens: [
      { produtoTemplateId: adesivoRecortado.id, descricao: "Adesivo Recortado - Vitrine", quantidade: 2, largura: 1, altura: 0.8 },
    ],
  }, "ADMIN");
  await atualizarStatusOrcamento(empresaId, orc2.id, "ENVIADO", "ADMIN");

  const orc3 = await createOrcamento(empresaId, {
    clienteId: clientePessoaFisica.id,
    vendedorId: vendedora.id,
    validadeDias: 10,
    observacoes: "Letra caixa para loja",
    ...configPadrao,
    itens: [{ produtoTemplateId: letraCaixa.id, descricao: "Letra Caixa ACM - Fachada", quantidade: 3 }],
  }, "ADMIN");

  const orc4 = await createOrcamento(empresaId, {
    clienteId: clientePadaria.id,
    vendedorId: vendedora.id,
    validadeDias: 15,
    observacoes: "",
    ...configPadrao,
    itens: [
      { produtoTemplateId: bannerLona.id, descricao: "Banner Lona 440g - Promoção", quantidade: 2, largura: 2, altura: 1 },
    ],
  }, "ADMIN");
  await atualizarStatusOrcamento(empresaId, orc4.id, "ENVIADO", "ADMIN");
  await atualizarStatusOrcamento(empresaId, orc4.id, "APROVADO", "ADMIN");
  await converterEmOrdemProducao(empresaId, orc4.id);

  console.log("Orçamentos criados (rascunho, enviado, aprovado e convertidos)");

  // ---------- Financeiro ----------
  const fornecedor = await createFornecedor(empresaId, {
    nome: "Distribuidora de Insumos Gráficos Ltda",
    documento: "33444555000166",
    telefone: "(11) 3000-1000",
  });

  const contaVencida = await createContaPagar(empresaId, {
    fornecedorId: fornecedor.id,
    descricao: "Compra de lona e vinil",
    categoria: "Insumos",
    valorCentavos: 180_000,
    dataVencimento: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    recorrente: false,
  });
  await createContaPagar(empresaId, {
    fornecedorId: fornecedor.id,
    descricao: "Manutenção da impressora",
    categoria: "Manutenção",
    valorCentavos: 45_000,
    dataVencimento: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    recorrente: false,
  });
  await marcarContaPagarPaga(empresaId, contaVencida.id);
  console.log("Contas a pagar criadas (uma já paga, uma pendente)");
  console.log("Contas a receber: geradas automaticamente pelos orçamentos convertidos acima");

  // ---------- CRM ----------
  await createLead(empresaId, {
    nome: "Mercado Bom Preço",
    telefone: "(11) 95555-4444",
    origem: "INDICACAO",
    criarOportunidade: true,
    titulo: "Fachada completa - Mercado Bom Preço",
    valorEstimadoCentavos: 800_000,
  });
  await createLead(empresaId, {
    nome: "Academia Corpo em Forma",
    telefone: "(11) 94444-5555",
    origem: "INSTAGRAM",
    criarOportunidade: true,
    titulo: "Banners internos - Academia",
    valorEstimadoCentavos: 250_000,
  });
  await createLead(empresaId, {
    nome: "Consultório Dr. Paulo",
    email: "paulo@consultorio.com",
    origem: "SITE",
    criarOportunidade: false,
  });
  console.log("Leads e oportunidades de CRM criados");

  await imprimirResumo(empresaId, emailAdmin, senhaAdmin);
}

async function criarFuncionarioComLogin(
  empresaId: string,
  dados: {
    nome: string;
    email: string;
    cargo: string;
    papel: "ADMIN" | "VENDEDOR" | "PRODUCAO" | "FINANCEIRO";
    percentualComissao?: number;
  },
) {
  const senha = "123456";
  const usuario = await prisma.usuario.create({
    data: { nome: dados.nome, email: dados.email, senhaHash: await hashPassword(senha) },
  });
  await prisma.usuarioEmpresa.create({ data: { usuarioId: usuario.id, empresaId, papel: dados.papel } });
  return prisma.funcionario.create({
    data: {
      empresaId,
      usuarioId: usuario.id,
      nome: dados.nome,
      cargo: dados.cargo,
      email: dados.email,
      percentualComissao: dados.percentualComissao ?? null,
    },
  });
}

async function imprimirResumo(empresaId: string, emailAdmin: string, senhaAdmin: string) {
  console.log("\nSeed concluído. Login (administrador):");
  console.log(`  E-mail: ${emailAdmin}`);
  console.log(`  Senha:  ${senhaAdmin}`);
  console.log("\nOutros logins de exemplo (senha: 123456):");
  console.log("  marina@exemplo.com.br    (Vendedora)");
  console.log("  carlos@exemplo.com.br    (Produção)");
  console.log("  fernanda@exemplo.com.br  (Financeiro)");
  void empresaId;
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
