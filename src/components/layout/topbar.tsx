"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogOut, ChevronDown, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { NotificacoesBell } from "@/components/layout/notificacoes-bell";

interface Empresa {
  id: string;
  nomeFantasia: string;
}

export function Topbar({
  usuarioNome,
  empresaNome,
  empresasDisponiveis,
}: {
  usuarioNome: string;
  empresaNome: string;
  empresasDisponiveis: Empresa[];
}) {
  const router = useRouter();
  const [trocando, setTrocando] = useState(false);

  async function trocarEmpresa(empresaId: string) {
    setTrocando(true);
    try {
      await fetch("/api/auth/empresa-ativa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ empresaId }),
      });
      router.push("/dashboard");
      router.refresh();
    } finally {
      setTrocando(false);
    }
  }

  async function sair() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="bg-sidebar text-sidebar-foreground ring-sidebar-border flex h-14 shrink-0 items-center justify-between rounded-2xl px-4 shadow-lg ring-1">
      {empresasDisponiveis.length > 1 ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" disabled={trocando} className="gap-1 font-medium">
              {empresaNome}
              <ChevronDown className="size-3.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuLabel>Trocar de empresa</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {empresasDisponiveis.map((empresa) => (
              <DropdownMenuItem key={empresa.id} onClick={() => trocarEmpresa(empresa.id)}>
                {empresa.nomeFantasia}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <span className="text-sm font-medium">{empresaNome}</span>
      )}

      <Button
        variant="ghost"
        size="sm"
        className="text-muted-foreground hover:text-foreground mx-2 hidden max-w-xs flex-1 items-center justify-between gap-2 font-normal sm:flex"
        onClick={() => window.dispatchEvent(new Event("abrir-navegacao-rapida"))}
      >
        <span className="flex items-center gap-2">
          <Search className="size-3.5" />
          Buscar ou navegar...
        </span>
        <kbd className="bg-muted/60 rounded border px-1.5 py-0.5 font-mono text-[10px]">Ctrl K</kbd>
      </Button>

      <div className="flex items-center gap-1">
        <Link href="/minha-conta" className="text-muted-foreground hover:text-foreground mr-2 text-sm underline-offset-2 hover:underline">
          {usuarioNome}
        </Link>
        <NotificacoesBell />
        <ThemeToggle />
        <Button variant="ghost" size="icon" onClick={sair} title="Sair">
          <LogOut className="size-4" />
        </Button>
      </div>
    </header>
  );
}
