"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Building2, Users, Contact } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PapelUsuario } from "@/generated/prisma/enums";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  papeis?: PapelUsuario[];
}

const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/clientes", label: "Clientes", icon: Contact, papeis: ["ADMIN", "VENDEDOR"] },
  { href: "/empresas", label: "Empresas", icon: Building2, papeis: ["ADMIN"] },
  { href: "/funcionarios", label: "Funcionários", icon: Users, papeis: ["ADMIN"] },
];

export function SidebarNav({ papel }: { papel: PapelUsuario }) {
  const pathname = usePathname();
  const items = NAV_ITEMS.filter((item) => !item.papeis || item.papeis.includes(papel));

  return (
    <nav className="grid gap-1 px-2">
      {items.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <Icon className="size-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
