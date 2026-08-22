/**
 * Catálogo estático de itens comuns do setor de comunicação visual, usado para
 * agilizar o cadastro inicial de materiais/máquinas/serviços/templates, e
 * também os custos diversos, hora homem e deslocamento lançados direto no
 * orçamento — o usuário escolhe da biblioteca em vez de digitar tudo do zero.
 * Valores de custo e distâncias são estimativas, editáveis depois de
 * adicionados.
 *
 * Puramente dados (sem "server-only") — importado tanto por componentes
 * client (para listar as opções) quanto pelo serviço de importação de
 * templates no servidor (para resolver a "receita" de cada template).
 */

export interface BibliotecaInsumo {
  nome: string;
  unidadeMedida: "M2" | "ML" | "UNIDADE" | "KG" | "L";
  custoUnitarioCentavos: number;
  percentualPerda: number;
  larguraBobinaMetros?: number;
}

export interface BibliotecaMaquina {
  nome: string;
  custoManutencaoMensalCentavos: number;
  horasProdutivasMes: number;
  valorAquisicaoCentavos?: number;
  vidaUtilMeses?: number;
}

export interface BibliotecaServico {
  nome: string;
  tempoPadraoMinutos: number;
  unidadeReferencia: "POR_M2" | "POR_UNIDADE" | "POR_METRO_LINEAR" | "FIXO";
  custoMaoDeObraHoraCentavos: number;
  /** Nome de uma BibliotecaMaquina — se ainda não existir na empresa, é criada junto ao importar o serviço/template. */
  maquinaSugerida?: string;
}

export interface BibliotecaCustoDiverso {
  nome: string;
  valorCentavos: number;
}

export interface BibliotecaHoraHomem {
  nome: string;
  valorHoraCentavos: number;
}

export interface BibliotecaDestinoDeslocamento {
  nome: string;
  regiao: "Salvador" | "Região Metropolitana";
  /** Distância aproximada de ida, em km, partindo de Simões Filho (sede da Psete) — editável no orçamento. */
  distanciaKm: number;
}

export interface BibliotecaTemplate {
  /** Slug estável usado como referência na importação — não muda mesmo se o nome do produto mudar. */
  chave: string;
  nome: string;
  categoria: string;
  unidadeBase: "M2" | "UNIDADE" | "ML";
  descricao?: string;
  insumos: { nome: string; quantidadePorUnidadeBase: number }[];
  servicos: { nome: string; quantidadePorUnidadeBase: number }[];
  /** Preço de mercado em Salvador por unidade base, pesquisado — flui para ProdutoTemplate.precoMercadoReferenciaCentavos ao importar. */
  precoMercadoReferenciaCentavos?: number;
}

export const BIBLIOTECA_MATERIAIS: BibliotecaInsumo[] = [
  // Lonas
  { nome: "Lona 340g", unidadeMedida: "M2", custoUnitarioCentavos: 1200, percentualPerda: 0.08, larguraBobinaMetros: 3.2 },
  { nome: "Lona 440g", unidadeMedida: "M2", custoUnitarioCentavos: 1500, percentualPerda: 0.08, larguraBobinaMetros: 3.2 },
  { nome: "Lona Fosca Premium", unidadeMedida: "M2", custoUnitarioCentavos: 1900, percentualPerda: 0.08, larguraBobinaMetros: 3.2 },
  { nome: "Lona 280g Backlight", unidadeMedida: "M2", custoUnitarioCentavos: 2200, percentualPerda: 0.08, larguraBobinaMetros: 3.2 },
  { nome: "Lona Blackout", unidadeMedida: "M2", custoUnitarioCentavos: 3500, percentualPerda: 0.08, larguraBobinaMetros: 3.2 },
  { nome: "Lona Night & Day (dupla face)", unidadeMedida: "M2", custoUnitarioCentavos: 4200, percentualPerda: 0.08, larguraBobinaMetros: 3.2 },
  // Adesivos / vinis
  { nome: "Vinil Adesivo Transparente", unidadeMedida: "M2", custoUnitarioCentavos: 3200, percentualPerda: 0.1, larguraBobinaMetros: 1.52 },
  { nome: "Vinil Adesivo Brilho", unidadeMedida: "M2", custoUnitarioCentavos: 2800, percentualPerda: 0.1, larguraBobinaMetros: 1.52 },
  { nome: "Vinil Adesivo Fosco", unidadeMedida: "M2", custoUnitarioCentavos: 2900, percentualPerda: 0.1, larguraBobinaMetros: 1.52 },
  { nome: "Vinil Adesivo Microperfurado (Vitrine)", unidadeMedida: "M2", custoUnitarioCentavos: 3800, percentualPerda: 0.1, larguraBobinaMetros: 1.52 },
  { nome: "Vinil Adesivo Jateado/Decorativo", unidadeMedida: "M2", custoUnitarioCentavos: 3600, percentualPerda: 0.1, larguraBobinaMetros: 1.22 },
  { nome: "Vinil Perfurado (One Way)", unidadeMedida: "M2", custoUnitarioCentavos: 4500, percentualPerda: 0.1, larguraBobinaMetros: 1.52 },
  { nome: "Vinil Refletivo", unidadeMedida: "M2", custoUnitarioCentavos: 6500, percentualPerda: 0.1, larguraBobinaMetros: 1.22 },
  { nome: "Vinil Cromado/Metalizado", unidadeMedida: "M2", custoUnitarioCentavos: 5800, percentualPerda: 0.1, larguraBobinaMetros: 1.0 },
  { nome: "Envelopamento Automotivo (Vinil PVC)", unidadeMedida: "M2", custoUnitarioCentavos: 5500, percentualPerda: 0.12, larguraBobinaMetros: 1.52 },
  // Papéis
  { nome: "Papel Fotográfico Brilho 150g", unidadeMedida: "M2", custoUnitarioCentavos: 1750, percentualPerda: 0.08, larguraBobinaMetros: 1.27 },
  { nome: "Papel Fotográfico Fosco 150g", unidadeMedida: "M2", custoUnitarioCentavos: 1800, percentualPerda: 0.08, larguraBobinaMetros: 1.27 },
  { nome: "Papel Couché 300g (sem adesivo)", unidadeMedida: "M2", custoUnitarioCentavos: 900, percentualPerda: 0.06 },
  { nome: "Etiqueta Adesiva Couché", unidadeMedida: "M2", custoUnitarioCentavos: 2200, percentualPerda: 0.1, larguraBobinaMetros: 1.0 },
  { nome: "Papel Adesivo Vinílico (Etiqueta Vinil)", unidadeMedida: "M2", custoUnitarioCentavos: 2600, percentualPerda: 0.1, larguraBobinaMetros: 1.0 },
  // Chapas rígidas — ACM / PS / MDF
  { nome: "ACM 3mm", unidadeMedida: "M2", custoUnitarioCentavos: 8500, percentualPerda: 0.05 },
  { nome: "ACM 4mm", unidadeMedida: "M2", custoUnitarioCentavos: 10500, percentualPerda: 0.05 },
  { nome: "Chapa PS 2mm", unidadeMedida: "M2", custoUnitarioCentavos: 3200, percentualPerda: 0.05 },
  { nome: "Chapa PS 3mm", unidadeMedida: "M2", custoUnitarioCentavos: 4200, percentualPerda: 0.05 },
  { nome: "Chapa PS 5mm", unidadeMedida: "M2", custoUnitarioCentavos: 5800, percentualPerda: 0.05 },
  { nome: "MDF Cru 3mm", unidadeMedida: "M2", custoUnitarioCentavos: 3500, percentualPerda: 0.05 },
  { nome: "MDF Cru 6mm", unidadeMedida: "M2", custoUnitarioCentavos: 5500, percentualPerda: 0.05 },
  { nome: "MDF Resinado 15mm", unidadeMedida: "M2", custoUnitarioCentavos: 12000, percentualPerda: 0.05 },
  { nome: "PVC Expandido 5mm (Foamboard)", unidadeMedida: "M2", custoUnitarioCentavos: 4500, percentualPerda: 0.05 },
  { nome: "EPS/Isopor para Letra Caixa 5cm", unidadeMedida: "M2", custoUnitarioCentavos: 3000, percentualPerda: 0.08 },
  // Acrílico
  { nome: "Acrílico Cristal 2mm", unidadeMedida: "M2", custoUnitarioCentavos: 9500, percentualPerda: 0.06 },
  { nome: "Acrílico Cristal 3mm", unidadeMedida: "M2", custoUnitarioCentavos: 13000, percentualPerda: 0.06 },
  { nome: "Acrílico Cristal 5mm", unidadeMedida: "M2", custoUnitarioCentavos: 19000, percentualPerda: 0.06 },
  { nome: "Acrílico Leitoso 3mm", unidadeMedida: "M2", custoUnitarioCentavos: 13500, percentualPerda: 0.06 },
  // Tecidos
  { nome: "Tecido Oxford", unidadeMedida: "M2", custoUnitarioCentavos: 3800, percentualPerda: 0.1, larguraBobinaMetros: 1.5 },
  { nome: "Tecido Backlight (Textil)", unidadeMedida: "M2", custoUnitarioCentavos: 4800, percentualPerda: 0.1, larguraBobinaMetros: 3.2 },
  { nome: "Tecido Malha para Wind Banner", unidadeMedida: "M2", custoUnitarioCentavos: 3200, percentualPerda: 0.1, larguraBobinaMetros: 1.6 },
  // LED e iluminação
  { nome: "Fita de LED 12V", unidadeMedida: "ML", custoUnitarioCentavos: 1800, percentualPerda: 0.03 },
  { nome: "Módulo de LED para Letreiro", unidadeMedida: "UNIDADE", custoUnitarioCentavos: 350, percentualPerda: 0.02 },
  { nome: "Fonte Chaveada 12V p/ LED", unidadeMedida: "UNIDADE", custoUnitarioCentavos: 4500, percentualPerda: 0.01 },
  // Acabamento / fixação
  { nome: "Ilhós Metálico", unidadeMedida: "UNIDADE", custoUnitarioCentavos: 30, percentualPerda: 0.02 },
  { nome: "Perfil de Alumínio para Letra Caixa", unidadeMedida: "ML", custoUnitarioCentavos: 2200, percentualPerda: 0.05 },
  { nome: "Perfil de Alumínio para Painel/Luminoso", unidadeMedida: "ML", custoUnitarioCentavos: 3200, percentualPerda: 0.05 },
  { nome: "Fita Dupla-Face Alta Fixação (VHB)", unidadeMedida: "ML", custoUnitarioCentavos: 450, percentualPerda: 0.05 },
  { nome: "Silicone/Cola de Contato", unidadeMedida: "UNIDADE", custoUnitarioCentavos: 1800, percentualPerda: 0.05 },
  { nome: "Parafuso + Bucha (kit fixação)", unidadeMedida: "UNIDADE", custoUnitarioCentavos: 80, percentualPerda: 0.02 },
  { nome: "Verniz de Proteção UV (aplicação)", unidadeMedida: "M2", custoUnitarioCentavos: 1200, percentualPerda: 0.1 },
  { nome: "Filme de Laminação Holográfica", unidadeMedida: "M2", custoUnitarioCentavos: 3500, percentualPerda: 0.1, larguraBobinaMetros: 1.3 },
];

export const BIBLIOTECA_MAQUINAS: BibliotecaMaquina[] = [
  { nome: "Impressora Solvente 3.2m", custoManutencaoMensalCentavos: 80000, horasProdutivasMes: 200, valorAquisicaoCentavos: 8000000, vidaUtilMeses: 60 },
  { nome: "Impressora Látex 1.6m", custoManutencaoMensalCentavos: 60000, horasProdutivasMes: 200, valorAquisicaoCentavos: 6000000, vidaUtilMeses: 60 },
  { nome: "Impressora UV Flatbed", custoManutencaoMensalCentavos: 100000, horasProdutivasMes: 160, valorAquisicaoCentavos: 15000000, vidaUtilMeses: 60 },
  { nome: "Impressora Sublimática", custoManutencaoMensalCentavos: 40000, horasProdutivasMes: 180, valorAquisicaoCentavos: 3500000, vidaUtilMeses: 60 },
  { nome: "Impressora DTF", custoManutencaoMensalCentavos: 45000, horasProdutivasMes: 180, valorAquisicaoCentavos: 4500000, vidaUtilMeses: 60 },
  { nome: "Prensa Térmica (Sublimação/DTF)", custoManutencaoMensalCentavos: 10000, horasProdutivasMes: 160, valorAquisicaoCentavos: 800000, vidaUtilMeses: 60 },
  { nome: "Plotter de Recorte", custoManutencaoMensalCentavos: 15000, horasProdutivasMes: 180, valorAquisicaoCentavos: 1500000, vidaUtilMeses: 48 },
  { nome: "Router CNC", custoManutencaoMensalCentavos: 50000, horasProdutivasMes: 150, valorAquisicaoCentavos: 4000000, vidaUtilMeses: 60 },
  { nome: "Router CNC a Laser (Corte/Gravação)", custoManutencaoMensalCentavos: 35000, horasProdutivasMes: 150, valorAquisicaoCentavos: 6500000, vidaUtilMeses: 60 },
  { nome: "Dobradeira/Viradeira de Chapa", custoManutencaoMensalCentavos: 20000, horasProdutivasMes: 140, valorAquisicaoCentavos: 3500000, vidaUtilMeses: 84 },
  { nome: "Máquina de Solda Inversora", custoManutencaoMensalCentavos: 8000, horasProdutivasMes: 120, valorAquisicaoCentavos: 600000, vidaUtilMeses: 60 },
  { nome: "Cabine de Pintura Eletrostática", custoManutencaoMensalCentavos: 25000, horasProdutivasMes: 140, valorAquisicaoCentavos: 5000000, vidaUtilMeses: 84 },
  { nome: "Laminadora Industrial de Rolo", custoManutencaoMensalCentavos: 12000, horasProdutivasMes: 180, valorAquisicaoCentavos: 1800000, vidaUtilMeses: 60 },
];

export const BIBLIOTECA_SERVICOS: BibliotecaServico[] = [
  { nome: "Impressão Digital (Solvente)", tempoPadraoMinutos: 3, unidadeReferencia: "POR_M2", custoMaoDeObraHoraCentavos: 2500, maquinaSugerida: "Impressora Solvente 3.2m" },
  { nome: "Impressão Látex", tempoPadraoMinutos: 4, unidadeReferencia: "POR_M2", custoMaoDeObraHoraCentavos: 2500, maquinaSugerida: "Impressora Látex 1.6m" },
  { nome: "Impressão UV", tempoPadraoMinutos: 5, unidadeReferencia: "POR_M2", custoMaoDeObraHoraCentavos: 2500, maquinaSugerida: "Impressora UV Flatbed" },
  { nome: "Impressão Sublimática", tempoPadraoMinutos: 4, unidadeReferencia: "POR_M2", custoMaoDeObraHoraCentavos: 2500, maquinaSugerida: "Impressora Sublimática" },
  { nome: "Impressão DTF", tempoPadraoMinutos: 4, unidadeReferencia: "POR_M2", custoMaoDeObraHoraCentavos: 2800, maquinaSugerida: "Impressora DTF" },
  { nome: "Prensagem Térmica (Transfer)", tempoPadraoMinutos: 3, unidadeReferencia: "FIXO", custoMaoDeObraHoraCentavos: 2500, maquinaSugerida: "Prensa Térmica (Sublimação/DTF)" },
  { nome: "Recorte em Plotter", tempoPadraoMinutos: 2, unidadeReferencia: "POR_M2", custoMaoDeObraHoraCentavos: 2200, maquinaSugerida: "Plotter de Recorte" },
  { nome: "Corte em Router CNC", tempoPadraoMinutos: 6, unidadeReferencia: "POR_M2", custoMaoDeObraHoraCentavos: 2800, maquinaSugerida: "Router CNC" },
  { nome: "Corte a Laser", tempoPadraoMinutos: 8, unidadeReferencia: "POR_M2", custoMaoDeObraHoraCentavos: 3200, maquinaSugerida: "Router CNC a Laser (Corte/Gravação)" },
  { nome: "Gravação/Corte em Acrílico (Router)", tempoPadraoMinutos: 8, unidadeReferencia: "POR_M2", custoMaoDeObraHoraCentavos: 3200, maquinaSugerida: "Router CNC" },
  { nome: "Dobra de Chapa Metálica", tempoPadraoMinutos: 5, unidadeReferencia: "POR_METRO_LINEAR", custoMaoDeObraHoraCentavos: 3000, maquinaSugerida: "Dobradeira/Viradeira de Chapa" },
  { nome: "Solda", tempoPadraoMinutos: 10, unidadeReferencia: "POR_METRO_LINEAR", custoMaoDeObraHoraCentavos: 4500, maquinaSugerida: "Máquina de Solda Inversora" },
  { nome: "Pintura Eletrostática", tempoPadraoMinutos: 6, unidadeReferencia: "POR_M2", custoMaoDeObraHoraCentavos: 3500, maquinaSugerida: "Cabine de Pintura Eletrostática" },
  { nome: "Laminação", tempoPadraoMinutos: 2, unidadeReferencia: "POR_M2", custoMaoDeObraHoraCentavos: 2200 },
  { nome: "Laminação Industrial (Rolo)", tempoPadraoMinutos: 2, unidadeReferencia: "POR_M2", custoMaoDeObraHoraCentavos: 2200, maquinaSugerida: "Laminadora Industrial de Rolo" },
  { nome: "Aplicação/Instalação", tempoPadraoMinutos: 8, unidadeReferencia: "POR_M2", custoMaoDeObraHoraCentavos: 3000 },
  { nome: "Instalação de Letreiro Luminoso (Elétrica)", tempoPadraoMinutos: 120, unidadeReferencia: "FIXO", custoMaoDeObraHoraCentavos: 5500 },
  { nome: "Envelopamento Veicular (Aplicação Especializada)", tempoPadraoMinutos: 25, unidadeReferencia: "POR_M2", custoMaoDeObraHoraCentavos: 4000 },
  { nome: "Montagem de Estrutura Metálica", tempoPadraoMinutos: 180, unidadeReferencia: "FIXO", custoMaoDeObraHoraCentavos: 4500 },
  { nome: "Costura de Lona/Tecido", tempoPadraoMinutos: 6, unidadeReferencia: "POR_METRO_LINEAR", custoMaoDeObraHoraCentavos: 3000 },
  { nome: "Colagem de Acrílico/PVC", tempoPadraoMinutos: 10, unidadeReferencia: "POR_UNIDADE", custoMaoDeObraHoraCentavos: 3200 },
  { nome: "Acabamento com Ilhoses", tempoPadraoMinutos: 15, unidadeReferencia: "FIXO", custoMaoDeObraHoraCentavos: 2000 },
];

export const BIBLIOTECA_CUSTOS_DIVERSOS: BibliotecaCustoDiverso[] = [
  { nome: "Frete/transportadora", valorCentavos: 8000 },
  { nome: "Embalagem reforçada / cantoneira", valorCentavos: 3500 },
  { nome: "Taxa de urgência", valorCentavos: 15000 },
  { nome: "Locação de andaime/plataforma", valorCentavos: 25000 },
  { nome: "Aluguel de caçamba/guindauto", valorCentavos: 35000 },
  { nome: "Estacionamento/pedágio", valorCentavos: 2000 },
  { nome: "ART/laudo técnico", valorCentavos: 20000 },
  { nome: "Seguro de transporte da peça", valorCentavos: 5000 },
];

export const BIBLIOTECA_HORA_HOMEM: BibliotecaHoraHomem[] = [
  { nome: "Auxiliar de instalação", valorHoraCentavos: 2500 },
  { nome: "Instalador", valorHoraCentavos: 3500 },
  { nome: "Técnico especializado (elétrica/estrutura)", valorHoraCentavos: 5500 },
  { nome: "Motorista", valorHoraCentavos: 3000 },
  { nome: "Operador de máquina", valorHoraCentavos: 3500 },
  { nome: "Designer/arte-finalista (hora extra)", valorHoraCentavos: 4500 },
];

/** Valor padrão por km rodado (ida) — cobre combustível + desgaste do veículo, editável no orçamento. */
export const DESLOCAMENTO_VALOR_KM_CENTAVOS = 250;

/**
 * Distâncias aproximadas de ida partindo de Simões Filho/BA, onde a Psete fica
 * sediada — dentro da própria Região Metropolitana de Salvador. Servem só
 * para agilizar o preenchimento; o km e o valor por km continuam editáveis.
 */
export const BIBLIOTECA_DESTINOS_DESLOCAMENTO: BibliotecaDestinoDeslocamento[] = [
  { nome: "Simões Filho (local)", regiao: "Região Metropolitana", distanciaKm: 5 },
  { nome: "Salvador - Subúrbio/Periferia (Águas Claras, Paripe)", regiao: "Salvador", distanciaKm: 15 },
  { nome: "Salvador - Cidade Baixa/Comércio", regiao: "Salvador", distanciaKm: 25 },
  { nome: "Salvador - Centro/Barris", regiao: "Salvador", distanciaKm: 28 },
  { nome: "Salvador - Pituba/Itaigara/Iguatemi", regiao: "Salvador", distanciaKm: 38 },
  { nome: "Salvador - Barra/Orla", regiao: "Salvador", distanciaKm: 42 },
  { nome: "Salvador - Aeroporto", regiao: "Salvador", distanciaKm: 48 },
  { nome: "Candeias", regiao: "Região Metropolitana", distanciaKm: 15 },
  { nome: "São Francisco do Conde", regiao: "Região Metropolitana", distanciaKm: 20 },
  { nome: "Dias d'Ávila", regiao: "Região Metropolitana", distanciaKm: 22 },
  { nome: "Camaçari", regiao: "Região Metropolitana", distanciaKm: 35 },
  { nome: "Lauro de Freitas", regiao: "Região Metropolitana", distanciaKm: 40 },
  { nome: "Madre de Deus", regiao: "Região Metropolitana", distanciaKm: 35 },
];

export const BIBLIOTECA_TEMPLATES: BibliotecaTemplate[] = [
  // Banners
  {
    chave: "banner-lona-440",
    nome: "Banner Lona 440g",
    categoria: "Banners",
    unidadeBase: "M2",
    descricao: "Banner em lona 440g com acabamento em ilhoses",
    insumos: [{ nome: "Lona 440g", quantidadePorUnidadeBase: 1 }],
    servicos: [
      { nome: "Impressão Digital (Solvente)", quantidadePorUnidadeBase: 3 },
      { nome: "Acabamento com Ilhoses", quantidadePorUnidadeBase: 15 },
    ],
    // Faixa observada em gráficas de Salvador para lona com bainha/ilhós (ex.: grafica.leoartes.com.br), R$42-65/m².
    precoMercadoReferenciaCentavos: 5500,
  },
  {
    chave: "banner-backlight",
    nome: "Banner Backlight",
    categoria: "Banners",
    unidadeBase: "M2",
    descricao: "Banner em lona 280g backlight para iluminação",
    insumos: [{ nome: "Lona 280g Backlight", quantidadePorUnidadeBase: 1 }],
    servicos: [{ nome: "Impressão Látex", quantidadePorUnidadeBase: 4 }],
    // Estimativa — produto premium (iluminado), sem referência pública direta encontrada.
    precoMercadoReferenciaCentavos: 6500,
  },
  // Fachadas
  {
    chave: "fachada-blackout",
    nome: "Fachada em Lona Blackout",
    categoria: "Fachadas",
    unidadeBase: "M2",
    descricao: "Fechamento de fachada em lona blackout com instalação",
    insumos: [{ nome: "Lona Blackout", quantidadePorUnidadeBase: 1 }],
    servicos: [
      { nome: "Impressão Digital (Solvente)", quantidadePorUnidadeBase: 3 },
      { nome: "Aplicação/Instalação", quantidadePorUnidadeBase: 8 },
    ],
    precoMercadoReferenciaCentavos: 9500,
  },
  // Adesivos
  {
    chave: "adesivo-recortado",
    nome: "Adesivo Vinil Recortado",
    categoria: "Adesivos",
    unidadeBase: "M2",
    descricao: "Adesivo em vinil brilho, impresso e recortado sob medida",
    insumos: [{ nome: "Vinil Adesivo Brilho", quantidadePorUnidadeBase: 1 }],
    servicos: [
      { nome: "Impressão Digital (Solvente)", quantidadePorUnidadeBase: 3 },
      { nome: "Recorte em Plotter", quantidadePorUnidadeBase: 2 },
    ],
    // Referência real: joeldagrafica.com.br cobra R$39,90/m² por adesivo vinil impresso — mercado
    // de Salvador é bem competitivo nesse item, margem naturalmente mais apertada que em itens especiais.
    precoMercadoReferenciaCentavos: 4200,
  },
  {
    chave: "adesivo-perfurado-vidro",
    nome: "Adesivo Perfurado para Vidro",
    categoria: "Adesivos",
    unidadeBase: "M2",
    descricao: "Vinil perfurado (one way) para aplicação em vidro/vitrine",
    insumos: [{ nome: "Vinil Perfurado (One Way)", quantidadePorUnidadeBase: 1 }],
    servicos: [
      { nome: "Impressão Digital (Solvente)", quantidadePorUnidadeBase: 3 },
      { nome: "Aplicação/Instalação", quantidadePorUnidadeBase: 8 },
    ],
    precoMercadoReferenciaCentavos: 11000,
  },
  {
    chave: "adesivo-microperfurado-vitrine",
    nome: "Adesivo Microperfurado para Vitrine",
    categoria: "Adesivos",
    unidadeBase: "M2",
    descricao: "Vinil microperfurado para vitrines — visão parcial de dentro para fora",
    insumos: [{ nome: "Vinil Adesivo Microperfurado (Vitrine)", quantidadePorUnidadeBase: 1 }],
    servicos: [
      { nome: "Impressão Digital (Solvente)", quantidadePorUnidadeBase: 3 },
      { nome: "Aplicação/Instalação", quantidadePorUnidadeBase: 6 },
    ],
    precoMercadoReferenciaCentavos: 8500,
  },
  {
    chave: "adesivo-refletivo-sinalizacao",
    nome: "Adesivo Refletivo para Sinalização",
    categoria: "Adesivos",
    unidadeBase: "M2",
    descricao: "Vinil refletivo para placas de sinalização viária/industrial",
    insumos: [{ nome: "Vinil Refletivo", quantidadePorUnidadeBase: 1 }],
    servicos: [
      { nome: "Impressão Digital (Solvente)", quantidadePorUnidadeBase: 3 },
      { nome: "Recorte em Plotter", quantidadePorUnidadeBase: 2 },
    ],
    precoMercadoReferenciaCentavos: 14000,
  },
  {
    chave: "letreiro-recortado-cromado",
    nome: "Letras Recortadas em Vinil Cromado",
    categoria: "Adesivos",
    unidadeBase: "M2",
    descricao: "Letras avulsas recortadas em vinil cromado/metalizado, aplicadas na parede",
    insumos: [{ nome: "Vinil Cromado/Metalizado", quantidadePorUnidadeBase: 1 }],
    servicos: [
      { nome: "Recorte em Plotter", quantidadePorUnidadeBase: 3 },
      { nome: "Aplicação/Instalação", quantidadePorUnidadeBase: 10 },
    ],
    precoMercadoReferenciaCentavos: 22000,
  },
  {
    chave: "etiqueta-adesiva",
    nome: "Etiqueta Adesiva Personalizada",
    categoria: "Adesivos",
    unidadeBase: "M2",
    descricao: "Etiquetas em papel couché adesivo, impressas e recortadas",
    insumos: [{ nome: "Etiqueta Adesiva Couché", quantidadePorUnidadeBase: 1 }],
    servicos: [
      { nome: "Impressão Digital (Solvente)", quantidadePorUnidadeBase: 3 },
      { nome: "Recorte em Plotter", quantidadePorUnidadeBase: 2 },
    ],
    precoMercadoReferenciaCentavos: 6500,
  },
  // Placas e Letreiros
  {
    chave: "placa-acm",
    nome: "Placa ACM Impressa",
    categoria: "Placas e Letreiros",
    unidadeBase: "M2",
    descricao: "Placa em chapa ACM 3mm com impressão UV e corte em CNC",
    insumos: [{ nome: "ACM 3mm", quantidadePorUnidadeBase: 1 }],
    servicos: [
      { nome: "Impressão UV", quantidadePorUnidadeBase: 5 },
      { nome: "Corte em Router CNC", quantidadePorUnidadeBase: 6 },
    ],
    // ACM instalado costuma variar bastante entre fornecedores em Salvador (até ~30%); valor no meio da faixa comum.
    precoMercadoReferenciaCentavos: 22000,
  },
  {
    chave: "placa-ps",
    nome: "Placa PS Impressa",
    categoria: "Placas e Letreiros",
    unidadeBase: "M2",
    descricao: "Placa em chapa PS 2mm com impressão digital",
    insumos: [{ nome: "Chapa PS 2mm", quantidadePorUnidadeBase: 1 }],
    servicos: [{ nome: "Impressão Digital (Solvente)", quantidadePorUnidadeBase: 3 }],
    precoMercadoReferenciaCentavos: 7500,
  },
  {
    chave: "letra-caixa-acm",
    nome: "Letra Caixa em ACM (sem iluminação)",
    categoria: "Placas e Letreiros",
    unidadeBase: "UNIDADE",
    descricao: "Letra caixa em chapa ACM, sem iluminação — por letra",
    insumos: [{ nome: "ACM 3mm", quantidadePorUnidadeBase: 0.3 }],
    servicos: [{ nome: "Corte em Router CNC", quantidadePorUnidadeBase: 10 }],
    precoMercadoReferenciaCentavos: 25000,
  },
  {
    chave: "letra-caixa-aluminio-led",
    nome: "Letra Caixa em Alumínio com LED",
    categoria: "Letreiros Luminosos",
    unidadeBase: "UNIDADE",
    descricao: "Letra caixa em perfil de alumínio, face em acrílico leitoso e iluminação de LED — por letra",
    insumos: [
      { nome: "Perfil de Alumínio para Letra Caixa", quantidadePorUnidadeBase: 2 },
      { nome: "Acrílico Leitoso 3mm", quantidadePorUnidadeBase: 0.3 },
      { nome: "Fita de LED 12V", quantidadePorUnidadeBase: 1.5 },
    ],
    servicos: [
      { nome: "Dobra de Chapa Metálica", quantidadePorUnidadeBase: 2 },
      { nome: "Instalação de Letreiro Luminoso (Elétrica)", quantidadePorUnidadeBase: 90 },
    ],
    precoMercadoReferenciaCentavos: 45000,
  },
  {
    chave: "painel-fachada-luminoso",
    nome: "Painel de Fachada Luminoso",
    categoria: "Letreiros Luminosos",
    unidadeBase: "M2",
    descricao: "Painel de fachada em ACM com recorte vazado e iluminação de LED interna",
    insumos: [
      { nome: "ACM 4mm", quantidadePorUnidadeBase: 1 },
      { nome: "Fita de LED 12V", quantidadePorUnidadeBase: 3 },
    ],
    servicos: [
      { nome: "Corte em Router CNC", quantidadePorUnidadeBase: 6 },
      { nome: "Instalação de Letreiro Luminoso (Elétrica)", quantidadePorUnidadeBase: 20 },
    ],
    precoMercadoReferenciaCentavos: 35000,
  },
  {
    chave: "placa-acrilico-institucional",
    nome: "Placa Institucional em Acrílico",
    categoria: "Placas e Letreiros",
    unidadeBase: "UNIDADE",
    descricao: "Placa institucional/identificação em acrílico com impressão UV",
    insumos: [{ nome: "Acrílico Cristal 5mm", quantidadePorUnidadeBase: 0.2 }],
    servicos: [
      { nome: "Gravação/Corte em Acrílico (Router)", quantidadePorUnidadeBase: 6 },
      { nome: "Impressão UV", quantidadePorUnidadeBase: 2 },
    ],
    precoMercadoReferenciaCentavos: 9500,
  },
  // Totens e Displays
  {
    chave: "totem-acm-led",
    nome: "Totem em ACM com LED",
    categoria: "Totens e Displays",
    unidadeBase: "UNIDADE",
    descricao: "Totem autoportante em estrutura metálica revestida de ACM, com iluminação de LED (~3m² de face)",
    insumos: [
      { nome: "ACM 3mm", quantidadePorUnidadeBase: 3 },
      { nome: "Fita de LED 12V", quantidadePorUnidadeBase: 6 },
    ],
    servicos: [
      { nome: "Corte em Router CNC", quantidadePorUnidadeBase: 8 },
      { nome: "Instalação de Letreiro Luminoso (Elétrica)", quantidadePorUnidadeBase: 120 },
    ],
    precoMercadoReferenciaCentavos: 180000,
  },
  {
    chave: "display-balcao-ps",
    nome: "Display de Balcão em PS",
    categoria: "Totens e Displays",
    unidadeBase: "UNIDADE",
    descricao: "Display de balcão para PDV em chapa PS impressa e recortada",
    insumos: [{ nome: "Chapa PS 3mm", quantidadePorUnidadeBase: 0.5 }],
    servicos: [
      { nome: "Impressão Digital (Solvente)", quantidadePorUnidadeBase: 5 },
      { nome: "Corte em Router CNC", quantidadePorUnidadeBase: 4 },
    ],
    precoMercadoReferenciaCentavos: 35000,
  },
  {
    chave: "totem-pdv-ps",
    nome: "Totem de PDV em PS",
    categoria: "Totens e Displays",
    unidadeBase: "UNIDADE",
    descricao: "Totem de chão para ponto de venda, em chapa PS impressa",
    insumos: [{ nome: "Chapa PS 3mm", quantidadePorUnidadeBase: 1 }],
    servicos: [
      { nome: "Impressão Digital (Solvente)", quantidadePorUnidadeBase: 6 },
      { nome: "Corte em Router CNC", quantidadePorUnidadeBase: 5 },
    ],
    precoMercadoReferenciaCentavos: 28000,
  },
  {
    chave: "totem-direcional-interno",
    nome: "Totem Direcional Interno",
    categoria: "Sinalização Interna",
    unidadeBase: "UNIDADE",
    descricao: "Totem direcional/wayfinding para uso interno, estrutura leve",
    insumos: [
      { nome: "PVC Expandido 5mm (Foamboard)", quantidadePorUnidadeBase: 0.8 },
      { nome: "Perfil de Alumínio para Painel/Luminoso", quantidadePorUnidadeBase: 2 },
    ],
    servicos: [
      { nome: "Impressão Digital (Solvente)", quantidadePorUnidadeBase: 4 },
      { nome: "Montagem de Estrutura Metálica", quantidadePorUnidadeBase: 40 },
    ],
    precoMercadoReferenciaCentavos: 65000,
  },
  // Sinalização Interna
  {
    chave: "placa-sinalizacao-interna-ps",
    nome: "Placa de Sinalização Interna em PS",
    categoria: "Sinalização Interna",
    unidadeBase: "UNIDADE",
    descricao: "Placa de sinalização (banheiro, saída, setor) em PS 2mm impressa",
    insumos: [{ nome: "Chapa PS 2mm", quantidadePorUnidadeBase: 0.2 }],
    servicos: [{ nome: "Impressão Digital (Solvente)", quantidadePorUnidadeBase: 2 }],
    precoMercadoReferenciaCentavos: 4500,
  },
  {
    chave: "placa-identificacao-acrilico",
    nome: "Placa de Identificação em Acrílico",
    categoria: "Sinalização Interna",
    unidadeBase: "UNIDADE",
    descricao: "Placa de identificação de sala/setor em acrílico cristal gravado",
    insumos: [{ nome: "Acrílico Cristal 3mm", quantidadePorUnidadeBase: 0.15 }],
    servicos: [{ nome: "Gravação/Corte em Acrílico (Router)", quantidadePorUnidadeBase: 5 }],
    precoMercadoReferenciaCentavos: 8500,
  },
  // Envelopamento Veicular
  {
    chave: "envelopamento-total-veiculo",
    nome: "Envelopamento Total de Veículo (Vinil)",
    categoria: "Envelopamento Veicular",
    unidadeBase: "M2",
    descricao: "Envelopamento total em vinil PVC automotivo, impresso e aplicado",
    insumos: [{ nome: "Envelopamento Automotivo (Vinil PVC)", quantidadePorUnidadeBase: 1 }],
    servicos: [
      { nome: "Impressão Digital (Solvente)", quantidadePorUnidadeBase: 3 },
      { nome: "Envelopamento Veicular (Aplicação Especializada)", quantidadePorUnidadeBase: 25 },
    ],
    precoMercadoReferenciaCentavos: 12000,
  },
  {
    chave: "envelopamento-parcial-veiculo",
    nome: "Envelopamento Parcial (Portas/Capô)",
    categoria: "Envelopamento Veicular",
    unidadeBase: "M2",
    descricao: "Envelopamento parcial de veículo — portas, capô ou traseira",
    insumos: [{ nome: "Envelopamento Automotivo (Vinil PVC)", quantidadePorUnidadeBase: 1 }],
    servicos: [
      { nome: "Impressão Digital (Solvente)", quantidadePorUnidadeBase: 3 },
      { nome: "Envelopamento Veicular (Aplicação Especializada)", quantidadePorUnidadeBase: 30 },
    ],
    precoMercadoReferenciaCentavos: 14000,
  },
  {
    chave: "adesivagem-frota-simples",
    nome: "Adesivagem de Frota (Logo/Contato)",
    categoria: "Envelopamento Veicular",
    unidadeBase: "M2",
    descricao: "Aplicação de logo/telefone/redes sociais em veículo de frota",
    insumos: [{ nome: "Vinil Adesivo Brilho", quantidadePorUnidadeBase: 1 }],
    servicos: [
      { nome: "Impressão Digital (Solvente)", quantidadePorUnidadeBase: 3 },
      { nome: "Recorte em Plotter", quantidadePorUnidadeBase: 2 },
      { nome: "Aplicação/Instalação", quantidadePorUnidadeBase: 10 },
    ],
    precoMercadoReferenciaCentavos: 6500,
  },
  // Placas de Obra
  {
    chave: "placa-obra-lona",
    nome: "Placa de Obra em Lona",
    categoria: "Placas de Obra",
    unidadeBase: "M2",
    descricao: "Placa obrigatória de obra em lona com ilhoses, conforme normas do CREA/prefeitura",
    insumos: [{ nome: "Lona 340g", quantidadePorUnidadeBase: 1 }],
    servicos: [
      { nome: "Impressão Digital (Solvente)", quantidadePorUnidadeBase: 3 },
      { nome: "Acabamento com Ilhoses", quantidadePorUnidadeBase: 15 },
    ],
    precoMercadoReferenciaCentavos: 4500,
  },
  {
    chave: "placa-obra-compensado",
    nome: "Placa de Obra em Compensado/MDF",
    categoria: "Placas de Obra",
    unidadeBase: "M2",
    descricao: "Placa de obra rígida em MDF, montada sobre estrutura de madeira/metal",
    insumos: [{ nome: "MDF Cru 6mm", quantidadePorUnidadeBase: 1 }],
    servicos: [
      { nome: "Impressão Digital (Solvente)", quantidadePorUnidadeBase: 3 },
      { nome: "Montagem de Estrutura Metálica", quantidadePorUnidadeBase: 30 },
    ],
    precoMercadoReferenciaCentavos: 9500,
  },
  // Testeiras e PDV
  {
    chave: "testeira-loja-acm",
    nome: "Testeira de Loja em ACM",
    categoria: "Testeiras e PDV",
    unidadeBase: "ML",
    descricao: "Testeira de fachada de loja em ACM com impressão UV, por metro linear",
    insumos: [{ nome: "ACM 3mm", quantidadePorUnidadeBase: 0.4 }],
    servicos: [
      { nome: "Impressão UV", quantidadePorUnidadeBase: 5 },
      { nome: "Corte em Router CNC", quantidadePorUnidadeBase: 4 },
    ],
    precoMercadoReferenciaCentavos: 18000,
  },
  // Comunicação em Tecido
  {
    chave: "wind-banner",
    nome: "Wind Banner",
    categoria: "Comunicação em Tecido",
    unidadeBase: "UNIDADE",
    descricao: "Wind banner (banner de vento) completo com estrutura, tecido sublimado e base",
    insumos: [{ nome: "Tecido Malha para Wind Banner", quantidadePorUnidadeBase: 2.5 }],
    servicos: [
      { nome: "Impressão Sublimática", quantidadePorUnidadeBase: 8 },
      { nome: "Costura de Lona/Tecido", quantidadePorUnidadeBase: 15 },
    ],
    precoMercadoReferenciaCentavos: 22000,
  },
  {
    chave: "bandeira-promocional",
    nome: "Bandeira Promocional",
    categoria: "Comunicação em Tecido",
    unidadeBase: "UNIDADE",
    descricao: "Bandeira promocional em tecido oxford sublimado",
    insumos: [{ nome: "Tecido Oxford", quantidadePorUnidadeBase: 1.5 }],
    servicos: [
      { nome: "Impressão Sublimática", quantidadePorUnidadeBase: 6 },
      { nome: "Costura de Lona/Tecido", quantidadePorUnidadeBase: 10 },
    ],
    precoMercadoReferenciaCentavos: 9500,
  },
  {
    chave: "fachada-tecido-backlight",
    nome: "Fachada em Tecido Backlight",
    categoria: "Fachadas",
    unidadeBase: "M2",
    descricao: "Fachada em tecido têxtil backlight, mais leve que lona para grandes vãos",
    insumos: [{ nome: "Tecido Backlight (Textil)", quantidadePorUnidadeBase: 1 }],
    servicos: [
      { nome: "Impressão Látex", quantidadePorUnidadeBase: 4 },
      { nome: "Aplicação/Instalação", quantidadePorUnidadeBase: 8 },
    ],
    precoMercadoReferenciaCentavos: 9000,
  },
  // Impressos
  {
    chave: "foto-fosco-laminada",
    nome: "Impressão Fotográfica Laminada",
    categoria: "Impressos",
    unidadeBase: "M2",
    descricao: "Impressão em papel fotográfico fosco com laminação de proteção",
    insumos: [{ nome: "Papel Fotográfico Fosco 150g", quantidadePorUnidadeBase: 1 }],
    servicos: [
      { nome: "Impressão Digital (Solvente)", quantidadePorUnidadeBase: 3 },
      { nome: "Laminação", quantidadePorUnidadeBase: 2 },
    ],
    precoMercadoReferenciaCentavos: 5500,
  },
  {
    chave: "impressao-uv-pvc-expandido",
    nome: "Impressão UV em PVC Expandido",
    categoria: "Impressos",
    unidadeBase: "M2",
    descricao: "Impressão direta em PVC expandido (foamboard) via UV, sem necessidade de laminação",
    insumos: [{ nome: "PVC Expandido 5mm (Foamboard)", quantidadePorUnidadeBase: 1 }],
    servicos: [{ nome: "Impressão UV", quantidadePorUnidadeBase: 5 }],
    precoMercadoReferenciaCentavos: 9500,
  },
];
