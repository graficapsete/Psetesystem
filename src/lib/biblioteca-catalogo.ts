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
}

export const BIBLIOTECA_MATERIAIS: BibliotecaInsumo[] = [
  { nome: "Lona 440g", unidadeMedida: "M2", custoUnitarioCentavos: 1500, percentualPerda: 0.08, larguraBobinaMetros: 3.2 },
  { nome: "Lona 280g Backlight", unidadeMedida: "M2", custoUnitarioCentavos: 2200, percentualPerda: 0.08, larguraBobinaMetros: 3.2 },
  { nome: "Lona Blackout", unidadeMedida: "M2", custoUnitarioCentavos: 3500, percentualPerda: 0.08, larguraBobinaMetros: 3.2 },
  { nome: "Vinil Adesivo Brilho", unidadeMedida: "M2", custoUnitarioCentavos: 2800, percentualPerda: 0.1, larguraBobinaMetros: 1.52 },
  { nome: "Vinil Adesivo Fosco", unidadeMedida: "M2", custoUnitarioCentavos: 2900, percentualPerda: 0.1, larguraBobinaMetros: 1.52 },
  { nome: "Vinil Perfurado (One Way)", unidadeMedida: "M2", custoUnitarioCentavos: 4500, percentualPerda: 0.1, larguraBobinaMetros: 1.52 },
  { nome: "ACM 3mm", unidadeMedida: "M2", custoUnitarioCentavos: 8500, percentualPerda: 0.05 },
  { nome: "Chapa PS 2mm", unidadeMedida: "M2", custoUnitarioCentavos: 3200, percentualPerda: 0.05 },
  { nome: "Papel Fotográfico Fosco 150g", unidadeMedida: "M2", custoUnitarioCentavos: 1800, percentualPerda: 0.08, larguraBobinaMetros: 1.27 },
  { nome: "Etiqueta Adesiva Couché", unidadeMedida: "M2", custoUnitarioCentavos: 2200, percentualPerda: 0.1, larguraBobinaMetros: 1.0 },
  { nome: "Ilhós Metálico", unidadeMedida: "UNIDADE", custoUnitarioCentavos: 30, percentualPerda: 0.02 },
];

export const BIBLIOTECA_MAQUINAS: BibliotecaMaquina[] = [
  { nome: "Impressora Solvente 3.2m", custoManutencaoMensalCentavos: 80000, horasProdutivasMes: 200, valorAquisicaoCentavos: 8000000, vidaUtilMeses: 60 },
  { nome: "Impressora Látex 1.6m", custoManutencaoMensalCentavos: 60000, horasProdutivasMes: 200, valorAquisicaoCentavos: 6000000, vidaUtilMeses: 60 },
  { nome: "Impressora UV Flatbed", custoManutencaoMensalCentavos: 100000, horasProdutivasMes: 160, valorAquisicaoCentavos: 15000000, vidaUtilMeses: 60 },
  { nome: "Plotter de Recorte", custoManutencaoMensalCentavos: 15000, horasProdutivasMes: 180, valorAquisicaoCentavos: 1500000, vidaUtilMeses: 48 },
  { nome: "Router CNC", custoManutencaoMensalCentavos: 50000, horasProdutivasMes: 150, valorAquisicaoCentavos: 4000000, vidaUtilMeses: 60 },
];

export const BIBLIOTECA_SERVICOS: BibliotecaServico[] = [
  { nome: "Impressão Digital (Solvente)", tempoPadraoMinutos: 3, unidadeReferencia: "POR_M2", custoMaoDeObraHoraCentavos: 2500, maquinaSugerida: "Impressora Solvente 3.2m" },
  { nome: "Impressão Látex", tempoPadraoMinutos: 4, unidadeReferencia: "POR_M2", custoMaoDeObraHoraCentavos: 2500, maquinaSugerida: "Impressora Látex 1.6m" },
  { nome: "Impressão UV", tempoPadraoMinutos: 5, unidadeReferencia: "POR_M2", custoMaoDeObraHoraCentavos: 2500, maquinaSugerida: "Impressora UV Flatbed" },
  { nome: "Recorte em Plotter", tempoPadraoMinutos: 2, unidadeReferencia: "POR_M2", custoMaoDeObraHoraCentavos: 2200, maquinaSugerida: "Plotter de Recorte" },
  { nome: "Corte em Router CNC", tempoPadraoMinutos: 6, unidadeReferencia: "POR_M2", custoMaoDeObraHoraCentavos: 2800, maquinaSugerida: "Router CNC" },
  { nome: "Laminação", tempoPadraoMinutos: 2, unidadeReferencia: "POR_M2", custoMaoDeObraHoraCentavos: 2200 },
  { nome: "Aplicação/Instalação", tempoPadraoMinutos: 8, unidadeReferencia: "POR_M2", custoMaoDeObraHoraCentavos: 3000 },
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
  },
  {
    chave: "banner-backlight",
    nome: "Banner Backlight",
    categoria: "Banners",
    unidadeBase: "M2",
    descricao: "Banner em lona 280g backlight para iluminação",
    insumos: [{ nome: "Lona 280g Backlight", quantidadePorUnidadeBase: 1 }],
    servicos: [{ nome: "Impressão Látex", quantidadePorUnidadeBase: 4 }],
  },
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
  },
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
  },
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
  },
  {
    chave: "placa-ps",
    nome: "Placa PS Impressa",
    categoria: "Placas e Letreiros",
    unidadeBase: "M2",
    descricao: "Placa em chapa PS 2mm com impressão digital",
    insumos: [{ nome: "Chapa PS 2mm", quantidadePorUnidadeBase: 1 }],
    servicos: [{ nome: "Impressão Digital (Solvente)", quantidadePorUnidadeBase: 3 }],
  },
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
  },
];
