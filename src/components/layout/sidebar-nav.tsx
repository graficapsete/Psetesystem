"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  NAV_GROUPS,
  ITEM_CONFIGURACOES,
  configSecoesVisiveis,
  ehAtivo,
  filtrarPorPapel,
  type NavItem,
} from "@/lib/navegacao";
import type { PapelUsuario } from "@/generated/prisma/enums";

/** Um item "casa" com a rota atual se ele — ou algum sub-item dele — estiver ativo. */
function itemOuFilhoAtivo(pathname: string, item: NavItem): boolean {
  return ehAtivo(pathname, item.href) || (item.subItens ?? []).some((sub) => ehAtivo(pathname, sub.href));
}

export function SidebarNav({ papel, rail = false }: { papel: PapelUsuario; rail?: boolean }) {
  const pathname = usePathname();

  // Grupo que contém a rota atual. É o que define qual accordion abre sozinho, para o
  // usuário nunca perder de vista onde está ao navegar por link direto ou pelo Ctrl+K.
  const grupoDoAtivo = useMemo(
    () => NAV_GROUPS.find((g) => g.items.some((item) => itemOuFilhoAtivo(pathname, item)))?.id ?? null,
    [pathname],
  );

  // Um único grupo aberto por vez. Sem persistência de propósito: o estado é derivado de
  // onde você está, então não há o "tudo aberto" que aparecia antes da hidratação.
  const [grupoAberto, setGrupoAberto] = useState<string | null>(grupoDoAtivo);

  useEffect(() => {
    if (grupoDoAtivo) setGrupoAberto(grupoDoAtivo);
  }, [grupoDoAtivo]);

  const secoesConfig = configSecoesVisiveis(papel);
  const ConfigIcon = ITEM_CONFIGURACOES.icon;
  const configAtivo =
    ehAtivo(pathname, ITEM_CONFIGURACOES.href) ||
    secoesConfig.some((secao) => secao.itens.some((item) => ehAtivo(pathname, item.href)));

  return (
    <nav className="grid gap-3 px-2">
      {NAV_GROUPS.map((group) => {
        const items = filtrarPorPapel(group.items, papel);
        if (items.length === 0) return null;

        // Grupo sem label não tem cabeçalho nem recolhe — é o bloco do dia a dia.
        const aberto = rail || !group.label || grupoAberto === group.id;

        return (
          <div
            key={group.id}
            className={cn(
              "grid gap-1",
              !rail && group.label && "border-sidebar-border/60 border-t pt-2 first:border-t-0 first:pt-0",
            )}
          >
            {group.label && !rail && (
              <button
                type="button"
                onClick={() => setGrupoAberto((atual) => (atual === group.id ? null : group.id))}
                aria-expanded={aberto}
                className="text-muted-foreground hover:text-sidebar-foreground flex w-full items-center justify-between px-3 py-1 text-xs font-semibold tracking-wide uppercase"
              >
                {group.label}
                <ChevronDown className={cn("size-3.5 shrink-0 transition-transform", !aberto && "-rotate-90")} />
              </button>
            )}
            {aberto &&
              items.map((item) => {
                const active = ehAtivo(pathname, item.href);
                const Icon = item.icon;
                const subItens = filtrarPorPapel(item.subItens ?? [], papel);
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
                              "ml-4 flex items-center gap-2 rounded-xl border-l py-1.5 pl-3 text-sm font-medium transition-colors",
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

      {/* Rodapé: só existe se sobrar alguma tela de configuração para este papel. */}
      {secoesConfig.length > 0 && (
        <div className="border-sidebar-border/60 grid gap-1 border-t pt-2">
          <Link
            href={ITEM_CONFIGURACOES.href}
            title={rail ? ITEM_CONFIGURACOES.label : undefined}
            className={cn(
              "flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
              rail && "justify-center px-0",
              configAtivo
                ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground",
            )}
          >
            <ConfigIcon className="size-4 shrink-0" />
            {!rail && ITEM_CONFIGURACOES.label}
          </Link>
        </div>
      )}
    </nav>
  );
}
