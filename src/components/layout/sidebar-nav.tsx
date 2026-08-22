"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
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
  ChevronDown,
  LayoutPanelTop,
  FileCog,
  Wallet2,
  MessageCircle,
  Smartphone,
  ListChecks,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { PapelUsuario } from "@/generated/prisma/enums";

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
  label?: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    id: "principal",
    items: [{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    id: "operacional",
    items: [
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
    ],
  },
  {
    id: "precificacao",
    label: "Precificação",
    items: [
      { href: "/precificacao/materiais", label: "Materiais", icon: Boxes, papeis: ["ADMIN"] },
      { href: "/precificacao/maquinas", label: "Máquinas", icon: Cog, papeis: ["ADMIN"] },
      {
        href: "/precificacao/custos-fixos",
        label: "Custos Fixos",
        icon: Receipt,
        papeis: ["ADMIN", "FINANCEIRO"],
      },
      { href: "/precificacao/servicos", label: "Serviços", icon: Wrench, papeis: ["ADMIN"] },
      { href: "/precificacao/templates", label: "Templates", icon: ClipboardList, papeis: ["ADMIN"] },
      { href: "/precificacao/configuracao", label: "Configuração", icon: Sliders, papeis: ["ADMIN"] },
    ],
  },
  {
    id: "financeiro",
    label: "Financeiro",
    items: [
      {
        href: "/financeiro/contas-a-pagar",
        label: "Contas a Pagar",
        icon: ArrowUpCircle,
        papeis: ["ADMIN", "FINANCEIRO"],
      },
      {
        href: "/financeiro/contas-a-receber",
        label: "Contas a Receber",
        icon: ArrowDownCircle,
        papeis: ["ADMIN", "FINANCEIRO"],
      },
      {
        href: "/financeiro/fluxo-de-caixa",
        label: "Fluxo de Caixa",
        icon: Wallet,
        papeis: ["ADMIN", "FINANCEIRO"],
      },
      {
        href: "/financeiro/fornecedores",
        label: "Fornecedores",
        icon: Truck,
        papeis: ["ADMIN", "FINANCEIRO"],
      },
      {
        href: "/financeiro/compras",
        label: "Compras",
        icon: ShoppingCart,
        papeis: ["ADMIN", "FINANCEIRO"],
      },
      {
        href: "/financeiro/conciliacao",
        label: "Conciliação Bancária",
        icon: Landmark,
        papeis: ["ADMIN", "FINANCEIRO"],
      },
      {
        href: "/financeiro/formas-pagamento",
        label: "Formas de Pagamento",
        icon: Wallet2,
        papeis: ["ADMIN", "FINANCEIRO"],
      },
      {
        href: "/notas-fiscais",
        label: "Notas Fiscais",
        icon: ScrollText,
        papeis: ["ADMIN", "FINANCEIRO", "VENDEDOR"],
      },
    ],
  },
  {
    id: "relatorios",
    label: "Relatórios",
    items: [
      {
        href: "/relatorios/gerencial",
        label: "Gerencial",
        icon: LayoutPanelTop,
        papeis: ["ADMIN"],
      },
      {
        href: "/relatorios/financeiro",
        label: "Financeiro",
        icon: BarChart3,
        papeis: ["ADMIN", "FINANCEIRO"],
      },
      { href: "/relatorios/vendas", label: "Vendas", icon: BarChart3, papeis: ["ADMIN", "VENDEDOR"] },
      { href: "/relatorios/producao", label: "Produção", icon: BarChart3, papeis: ["ADMIN", "PRODUCAO"] },
      { href: "/relatorios/precificacao", label: "Precificação", icon: BarChart3, papeis: ["ADMIN"] },
    ],
  },
  {
    id: "crm",
    label: "CRM",
    items: [
      { href: "/crm/pipeline", label: "Pipeline", icon: MessagesSquare, papeis: ["ADMIN", "VENDEDOR"] },
      { href: "/crm/leads", label: "Leads", icon: UserPlus, papeis: ["ADMIN", "VENDEDOR"] },
      { href: "/crm/conversas", label: "Conversas", icon: MessageCircle, papeis: ["ADMIN", "VENDEDOR"] },
      { href: "/crm/whatsapp", label: "WhatsApp", icon: Smartphone, papeis: ["ADMIN"] },
    ],
  },
  {
    id: "administracao",
    items: [
      { href: "/empresas", label: "Empresas", icon: Building2, papeis: ["ADMIN"] },
      { href: "/funcionarios", label: "Funcionários", icon: Users, papeis: ["ADMIN"] },
      { href: "/auditoria", label: "Auditoria", icon: History, papeis: ["ADMIN"] },
      {
        href: "/configuracoes/documentos",
        label: "Documentos (PDF)",
        icon: FileCog,
        papeis: ["ADMIN"],
      },
      {
        href: "/configuracoes/ia",
        label: "Assistência de IA",
        icon: Sparkles,
        papeis: ["ADMIN"],
      },
    ],
  },
];

const STORAGE_KEY = "sidebar-grupos-recolhidos";

function ehAtivo(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SidebarNav({ papel, rail = false }: { papel: PapelUsuario; rail?: boolean }) {
  const pathname = usePathname();
  const [recolhidos, setRecolhidos] = useState<Set<string>>(new Set());

  useEffect(() => {
    try {
      const salvo = localStorage.getItem(STORAGE_KEY);
      if (salvo) setRecolhidos(new Set(JSON.parse(salvo)));
    } catch {
      // localStorage indisponível (modo privado etc.) — segue com todos os grupos abertos
    }
  }, []);

  function alternarGrupo(id: string) {
    setRecolhidos((atual) => {
      const proximo = new Set(atual);
      if (proximo.has(id)) proximo.delete(id);
      else proximo.add(id);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify([...proximo]));
      } catch {
        // ignora falha de persistência
      }
      return proximo;
    });
  }

  return (
    <nav className="grid gap-3 px-2">
      {NAV_GROUPS.map((group) => {
        const items = group.items.filter((item) => !item.papeis || item.papeis.includes(papel));
        if (items.length === 0) return null;
        const grupoTemAtivo = items.some((item) => ehAtivo(pathname, item.href));
        // o grupo da página atual nunca fica escondido, mesmo se o usuário o recolheu antes
        const aberto = rail || grupoTemAtivo || !recolhidos.has(group.id);

        return (
          <div key={group.id} className={cn("grid gap-1", !rail && group.label && "border-sidebar-border/60 border-t pt-2 first:border-t-0 first:pt-0")}>
            {group.label && !rail && (
              <button
                type="button"
                onClick={() => alternarGrupo(group.id)}
                className="text-muted-foreground hover:text-sidebar-foreground flex w-full items-center justify-between px-3 text-xs font-semibold tracking-wide uppercase"
              >
                {group.label}
                <ChevronDown className={cn("size-3.5 shrink-0 transition-transform", !aberto && "-rotate-90")} />
              </button>
            )}
            {aberto &&
              items.map((item) => {
                const active = ehAtivo(pathname, item.href);
                const Icon = item.icon;
                const subItens = (item.subItens ?? []).filter((sub) => !sub.papeis || sub.papeis.includes(papel));
                return (
                  <div key={item.href} className="grid gap-1">
                    <Link
                      href={item.href}
                      title={rail ? item.label : undefined}
                      className={cn(
                        "flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                        rail && "justify-center px-0",
                        active
                          ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                          : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground",
                      )}
                    >
                      <Icon className="size-4 shrink-0" />
                      {!rail && item.label}
                    </Link>
                    {!rail &&
                      subItens.map((sub) => {
                        const subAtivo = ehAtivo(pathname, sub.href);
                        const SubIcon = sub.icon;
                        return (
                          <Link
                            key={sub.href}
                            href={sub.href}
                            className={cn(
                              "ml-4 flex items-center gap-2 rounded-xl border-l pl-3 py-1.5 text-sm font-medium transition-colors",
                              subAtivo
                                ? "border-sidebar-primary bg-sidebar-primary/10 text-sidebar-primary"
                                : "border-sidebar-border/60 text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground",
                            )}
                          >
                            <SubIcon className="size-3.5 shrink-0" />
                            {sub.label}
                          </Link>
                        );
                      })}
                  </div>
                );
              })}
          </div>
        );
      })}
    </nav>
  );
}
