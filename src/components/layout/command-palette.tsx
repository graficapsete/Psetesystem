"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Sun, Moon, Monitor } from "lucide-react";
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
import { NAV_GROUPS } from "@/components/layout/sidebar-nav";
import type { PapelUsuario } from "@/generated/prisma/enums";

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
        {NAV_GROUPS.map((group, i) => {
          const items = group.items.filter((item) => !item.papeis || item.papeis.includes(papel));
          if (items.length === 0) return null;
          return (
            <CommandGroup key={i} heading={group.label}>
              {items.map((item) => (
                <CommandItem key={item.href} value={item.label} onSelect={() => ir(item.href)}>
                  <item.icon className="size-4" />
                  {item.label}
                </CommandItem>
              ))}
            </CommandGroup>
          );
        })}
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
