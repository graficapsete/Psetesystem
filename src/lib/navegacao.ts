import {
  LayoutDashboard,
  Building2,
  Users,
  Contact,
  Boxes,
  Cog,
  Wrench,
  Receipt,
  ClipboardList,
  Sliders,
  FileText,
  Kanban,
  Truck,
  Wallet,
  ArrowDownCircle,
  ArrowUpCircle,
  BarChart3,
  UserPlus,
  MessagesSquare,
  ShoppingCart,
  LayoutGrid,
  History,
  ScrollText,
  Landmark,
  PackageCheck,
  LayoutPanelTop,
  FileCog,
  Wallet2,
  MessageCircle,
  Smartphone,
  ListChecks,
  Sparkles,
  HardDrive,
  Settings,
  UserCog,
} from "lucide-react";
import type { PapelUsuario } from "@/generated/prisma/enums";

/**
 * Modelo único de navegação do sistema, consumido por três lugares: a barra lateral
 * (sidebar-nav.tsx), a busca rápida do Ctrl+K (command-palette.tsx) e a página de
 * Configurações (/configuracoes). Manter aqui evita que uma tela nova apareça num
 * lugar e falte no outro.
 *
 * A divisão entre NAV_GROUPS e CONFIG_SECOES é por frequência de uso, não por tipo de
 * tela: o que se abre no dia a dia fica na lateral; o que se configura uma vez e quase
 * não se revisita fica em /configuracoes. Tudo aparece na busca do Ctrl+K.
 */

export interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  papeis?: PapelUsuario[];
  /** Sub-itens de uma aplicação auxiliar (ex.: Bobinas dentro de PCP) — exibidos indentados logo abaixo do item pai. */
  subItens?: NavItem[];
}

export interface NavGroup {
  id: string;
  /** Sem label = grupo sempre aberto, sem cabeçalho e sem botão de recolher. */
  label?: string;
  items: NavItem[];
}

export interface ConfigItem extends NavItem {
  /** Linha de apoio exibida no card da página de Configurações. */
  descricao: string;
}

export interface ConfigSecao {
  id: string;
  label: string;
  itens: ConfigItem[];
}

export function ehAtivo(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

// ============ NAVEGAÇÃO DO DIA A DIA (barra lateral) ============

export const NAV_GROUPS: NavGroup[] = [
  {
    // Sem label: o que se usa todo dia fica sempre à vista, sem precisar abrir grupo.
    id: "principal",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/clientes", label: "Clientes", icon: Contact, papeis: ["ADMIN", "VENDEDOR"] },
      { href: "/orcamentos", label: "Orçamentos", icon: FileText, papeis: ["ADMIN", "VENDEDOR"] },
      {
        href: "/pcp/quadro",
        label: "PCP",
        icon: Kanban,
        papeis: ["ADMIN", "PRODUCAO"],
        subItens: [
          { href: "/pcp/ordens", label: "OS", icon: ListChecks, papeis: ["ADMIN", "PRODUCAO"] },
          { href: "/pcp/bobinas", label: "Bobinas", icon: LayoutGrid, papeis: ["ADMIN", "PRODUCAO"] },
        ],
      },
      { href: "/entregas", label: "Entregas", icon: PackageCheck, papeis: ["ADMIN", "PRODUCAO"] },
      // Caixa de entrada do WhatsApp — uso diário, por isso fora do grupo CRM
      // (a configuração da instância mora em /configuracoes).
      { href: "/crm/conversas", label: "Conversas", icon: MessageCircle, papeis: ["ADMIN", "VENDEDOR"] },
    ],
  },
  {
    id: "crm",
    label: "CRM",
    items: [
      { href: "/crm/pipeline", label: "Pipeline", icon: MessagesSquare, papeis: ["ADMIN", "VENDEDOR"] },
      { href: "/crm/leads", label: "Leads", icon: UserPlus, papeis: ["ADMIN", "VENDEDOR"] },
    ],
  },
  {
    id: "financeiro",
    label: "Financeiro",
    items: [
      { href: "/financeiro/contas-a-pagar", label: "Contas a Pagar", icon: ArrowUpCircle, papeis: ["ADMIN", "FINANCEIRO"] },
      { href: "/financeiro/contas-a-receber", label: "Contas a Receber", icon: ArrowDownCircle, papeis: ["ADMIN", "FINANCEIRO"] },
      { href: "/financeiro/fluxo-de-caixa", label: "Fluxo de Caixa", icon: Wallet, papeis: ["ADMIN", "FINANCEIRO"] },
      { href: "/financeiro/compras", label: "Compras", icon: ShoppingCart, papeis: ["ADMIN", "FINANCEIRO"] },
      { href: "/financeiro/fornecedores", label: "Fornecedores", icon: Truck, papeis: ["ADMIN", "FINANCEIRO"] },
      { href: "/financeiro/conciliacao", label: "Conciliação Bancária", icon: Landmark, papeis: ["ADMIN", "FINANCEIRO"] },
      { href: "/notas-fiscais", label: "Notas Fiscais", icon: ScrollText, papeis: ["ADMIN", "FINANCEIRO", "VENDEDOR"] },
    ],
  },
  {
    id: "relatorios",
    label: "Relatórios",
    items: [
      { href: "/relatorios/gerencial", label: "Gerencial", icon: LayoutPanelTop, papeis: ["ADMIN"] },
      { href: "/relatorios/financeiro", label: "Financeiro", icon: BarChart3, papeis: ["ADMIN", "FINANCEIRO"] },
      { href: "/relatorios/vendas", label: "Vendas", icon: BarChart3, papeis: ["ADMIN", "VENDEDOR"] },
      { href: "/relatorios/producao", label: "Produção", icon: BarChart3, papeis: ["ADMIN", "PRODUCAO"] },
      { href: "/relatorios/precificacao", label: "Precificação", icon: BarChart3, papeis: ["ADMIN"] },
    ],
  },
];

/** Item de rodapé da lateral — só aparece se sobrar alguma seção de configuração para o papel. */
export const ITEM_CONFIGURACOES: NavItem = {
  href: "/configuracoes",
  label: "Configurações",
  icon: Settings,
};

// ============ CONFIGURAÇÕES (/configuracoes) ============

export const CONFIG_SECOES: ConfigSecao[] = [
  {
    id: "precificacao",
    label: "Precificação",
    itens: [
      {
        href: "/precificacao/materiais",
        label: "Materiais",
        icon: Boxes,
        papeis: ["ADMIN"],
        descricao: "Insumos, custo por unidade e percentual de perda",
      },
      {
        href: "/precificacao/maquinas",
        label: "Máquinas",
        icon: Cog,
        papeis: ["ADMIN"],
        descricao: "Depreciação, manutenção e custo-hora de cada equipamento",
      },
      {
        href: "/precificacao/servicos",
        label: "Serviços",
        icon: Wrench,
        papeis: ["ADMIN"],
        descricao: "Processos de produção, tempo padrão e mão de obra",
      },
      {
        href: "/precificacao/custos-fixos",
        label: "Custos Fixos",
        icon: Receipt,
        papeis: ["ADMIN", "FINANCEIRO"],
        descricao: "Aluguel, energia e demais despesas mensais da empresa",
      },
      {
        href: "/precificacao/templates",
        label: "Templates de Produto",
        icon: ClipboardList,
        papeis: ["ADMIN"],
        descricao: "Composição de materiais e serviços que forma o preço",
      },
      {
        href: "/precificacao/configuracao",
        label: "Parâmetros de Preço",
        icon: Sliders,
        papeis: ["ADMIN"],
        descricao: "Margem, imposto, comissão e overhead padrão",
      },
    ],
  },
  {
    id: "financeiro",
    label: "Financeiro",
    itens: [
      {
        href: "/financeiro/formas-pagamento",
        label: "Formas de Pagamento",
        icon: Wallet2,
        papeis: ["ADMIN", "FINANCEIRO"],
        descricao: "Meios de pagamento aceitos e prazos de recebimento",
      },
    ],
  },
  {
    id: "atendimento",
    label: "Atendimento",
    itens: [
      {
        href: "/crm/whatsapp",
        label: "WhatsApp",
        icon: Smartphone,
        papeis: ["ADMIN"],
        descricao: "Conexão da instância, chatbot e mensagens automáticas",
      },
    ],
  },
  {
    id: "integracoes",
    label: "Integrações",
    itens: [
      {
        href: "/configuracoes/ia",
        label: "Assistência de IA",
        icon: Sparkles,
        papeis: ["ADMIN"],
        descricao: "Chave da OpenAI e modelo usado nas sugestões",
      },
      {
        href: "/configuracoes/drive",
        label: "Google Drive",
        icon: HardDrive,
        papeis: ["ADMIN"],
        descricao: "Onde as artes e mídias são guardadas",
      },
    ],
  },
  {
    id: "documentos",
    label: "Documentos",
    itens: [
      {
        href: "/configuracoes/documentos",
        label: "Documentos (PDF)",
        icon: FileCog,
        papeis: ["ADMIN"],
        descricao: "Papel timbrado e layout dos PDFs enviados ao cliente",
      },
    ],
  },
  {
    id: "empresa",
    label: "Empresa",
    itens: [
      {
        href: "/empresas",
        label: "Empresas",
        icon: Building2,
        papeis: ["ADMIN"],
        descricao: "Dados cadastrais das empresas do grupo",
      },
      {
        href: "/funcionarios",
        label: "Funcionários",
        icon: Users,
        papeis: ["ADMIN"],
        descricao: "Equipe, papéis de acesso e vínculo com usuários",
      },
    ],
  },
  {
    id: "auditoria",
    label: "Auditoria",
    itens: [
      {
        href: "/auditoria",
        label: "Auditoria",
        icon: History,
        papeis: ["ADMIN"],
        descricao: "Histórico de quem alterou o quê no sistema",
      },
    ],
  },
  {
    // Sem restrição de papel: é a única seção que sobra para VENDEDOR/PRODUCAO, e é o que
    // finalmente dá um lugar na navegação para /minha-conta (antes só pelo nome no topo).
    id: "conta",
    label: "Conta",
    itens: [
      {
        href: "/minha-conta",
        label: "Minha Conta",
        icon: UserCog,
        descricao: "Seus dados de acesso e senha",
      },
    ],
  },
];

// ============ HELPERS DE FILTRO POR PAPEL ============

export function filtrarPorPapel<T extends { papeis?: PapelUsuario[] }>(itens: T[], papel: PapelUsuario): T[] {
  return itens.filter((item) => !item.papeis || item.papeis.includes(papel));
}

/** Seções de configuração visíveis para o papel, já sem as que ficariam vazias. */
export function configSecoesVisiveis(papel: PapelUsuario): ConfigSecao[] {
  return CONFIG_SECOES.map((secao) => ({ ...secao, itens: filtrarPorPapel(secao.itens, papel) })).filter(
    (secao) => secao.itens.length > 0,
  );
}
