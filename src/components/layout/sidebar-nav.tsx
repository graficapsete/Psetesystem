"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { PapelUsuario } from "@/generated/prisma/enums";

export interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  papeis?: PapelUsuario[];
}

export interface NavGroup {
  label?: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    items: [{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    items: [
      { href: "/clientes", label: "Clientes", icon: Contact, papeis: ["ADMIN", "VENDEDOR"] },
      { href: "/orcamentos", label: "Orçamentos", icon: FileText, papeis: ["ADMIN", "VENDEDOR"] },
      { href: "/pcp/quadro", label: "PCP", icon: Kanban, papeis: ["ADMIN", "PRODUCAO"] },
      { href: "/pcp/bobinas", label: "Bobinas", icon: LayoutGrid, papeis: ["ADMIN", "PRODUCAO"] },
      { href: "/entregas", label: "Entregas", icon: PackageCheck, papeis: ["ADMIN", "PRODUCAO"] },
    ],
  },
  {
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
        href: "/notas-fiscais",
        label: "Notas Fiscais",
        icon: ScrollText,
        papeis: ["ADMIN", "FINANCEIRO", "VENDEDOR"],
      },
    ],
  },
  {
    label: "Relatórios",
    items: [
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
    label: "CRM",
    items: [
      { href: "/crm/pipeline", label: "Pipeline", icon: MessagesSquare, papeis: ["ADMIN", "VENDEDOR"] },
      { href: "/crm/leads", label: "Leads", icon: UserPlus, papeis: ["ADMIN", "VENDEDOR"] },
    ],
  },
  {
    items: [
      { href: "/empresas", label: "Empresas", icon: Building2, papeis: ["ADMIN"] },
      { href: "/funcionarios", label: "Funcionários", icon: Users, papeis: ["ADMIN"] },
      { href: "/auditoria", label: "Auditoria", icon: History, papeis: ["ADMIN"] },
    ],
  },
];

export function SidebarNav({ papel }: { papel: PapelUsuario }) {
  const pathname = usePathname();

  return (
    <nav className="grid gap-4 px-2">
      {NAV_GROUPS.map((group, i) => {
        const items = group.items.filter((item) => !item.papeis || item.papeis.includes(papel));
        if (items.length === 0) return null;
        return (
          <div key={i} className="grid gap-1">
            {group.label && (
              <div className="text-muted-foreground px-3 text-xs font-semibold tracking-wide uppercase">
                {group.label}
              </div>
            )}
            {items.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                      : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground",
                  )}
                >
                  <Icon className="size-4" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        );
      })}
    </nav>
  );
}
