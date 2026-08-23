"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Sun, Moon, Monitor, FilePlus } from "lucide-react";
import { useTheme } from "next-themes";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { NAV_GROUPS, configSecoesVisiveis, filtrarPorPapel } from "@/lib/navegacao";
import type { PapelUsuario } from "@/generated/prisma/enums";

// Atalhos que não têm entrada própria na navegação, mas que faz sentido alcançar daqui.
const ACOES_RAPIDAS = [
  { href: "/orcamentos/novo", label: "Novo orçamento", icon: FilePlus, papeis: ["ADMIN", "VENDEDOR"] as PapelUsuario[] },
];

export function CommandPalette({ papel }: { papel: PapelUsuario }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { setTheme } = useTheme();

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((v) => !v);
      }
    }
    function onAbrir() {
      setOpen(true);
    }
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("abrir-navegacao-rapida", onAbrir);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("abrir-navegacao-rapida", onAbrir);
    };
  }, []);

  function ir(href: string) {
    setOpen(false);
    router.push(href);
  }

  async function sair() {
    setOpen(false);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <CommandDialog open={open} onOpenChange={setOpen} title="Navegação rápida" description="Buscar páginas e ações">
      <CommandInput placeholder="Para onde ir? (Ctrl+K)" />
      <CommandList>
        <CommandEmpty>Nada encontrado.</CommandEmpty>
        {NAV_GROUPS.map((group) => {
          // Achata os sub-itens (OS, Bobinas) no mesmo nível: eles são destinos de verdade
          // e antes ficavam inalcançáveis pela busca.
          const items = filtrarPorPapel(group.items, papel).flatMap((item) => [
            item,
            ...filtrarPorPapel(item.subItens ?? [], papel),
          ]);
          if (items.length === 0) return null;
          return (
            <CommandGroup key={group.id} heading={group.label ?? "Navegação"}>
              {items.map((item) => (
                <CommandItem key={item.href} value={item.label} onSelect={() => ir(item.href)}>
                  <item.icon className="size-4" />
                  {item.label}
                </CommandItem>
              ))}
            </CommandGroup>
          );
        })}

        {/* As telas de configuração saíram da barra lateral — a busca é como se chega nelas. */}
        {configSecoesVisiveis(papel).map((secao) => (
          <CommandGroup key={`config-${secao.id}`} heading={`Configurações · ${secao.label}`}>
            {secao.itens.map((item) => (
              <CommandItem key={item.href} value={item.label} onSelect={() => ir(item.href)}>
                <item.icon className="size-4" />
                {item.label}
              </CommandItem>
            ))}
          </CommandGroup>
        ))}

        {filtrarPorPapel(ACOES_RAPIDAS, papel).length > 0 && (
          <CommandGroup heading="Ações">
            {filtrarPorPapel(ACOES_RAPIDAS, papel).map((acao) => (
              <CommandItem key={acao.href} value={acao.label} onSelect={() => ir(acao.href)}>
                <acao.icon className="size-4" />
                {acao.label}
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        <CommandSeparator />
        <CommandGroup heading="Tema">
          <CommandItem value="Tema claro" onSelect={() => setTheme("light")}>
            <Sun className="size-4" />
            Tema claro
          </CommandItem>
          <CommandItem value="Tema escuro" onSelect={() => setTheme("dark")}>
            <Moon className="size-4" />
            Tema escuro
          </CommandItem>
          <CommandItem value="Tema do sistema" onSelect={() => setTheme("system")}>
            <Monitor className="size-4" />
            Tema do sistema
          </CommandItem>
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="Conta">
          <CommandItem value="Sair" onSelect={sair}>
            <LogOut className="size-4" />
            Sair
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
