"use client";

import { useEffect, useState } from "react";
import { PanelLeftClose, PanelLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { Topbar } from "@/components/layout/topbar";
import { CommandPalette } from "@/components/layout/command-palette";
import { RegistrationMark } from "@/components/ui/registration-mark";
import { cn } from "@/lib/utils";
import type { PapelUsuario } from "@/generated/prisma/enums";

const STORAGE_KEY = "sidebar-recolhida";

interface Empresa {
  id: string;
  nomeFantasia: string;
}

export function AppShell({
  papel,
  usuarioNome,
  empresaNome,
  empresasDisponiveis,
  children,
}: {
  papel: PapelUsuario;
  usuarioNome: string;
  empresaNome: string;
  empresasDisponiveis: Empresa[];
  children: React.ReactNode;
}) {
  const [rail, setRail] = useState(false);

  useEffect(() => {
    try {
      setRail(localStorage.getItem(STORAGE_KEY) === "1");
    } catch {
      // localStorage indisponível — mantém sidebar expandida por padrão
    }
  }, []);

  function alternarRail() {
    setRail((atual) => {
      const proximo = !atual;
      try {
        localStorage.setItem(STORAGE_KEY, proximo ? "1" : "0");
      } catch {
        // ignora falha de persistência
      }
      return proximo;
    });
  }

  return (
    <div className="flex h-full flex-1 gap-3 p-3">
      <CommandPalette papel={papel} />
      <aside
        className={cn(
          "bg-sidebar text-sidebar-foreground ring-sidebar-border hidden shrink-0 overflow-y-auto rounded-2xl py-4 shadow-lg ring-1 transition-[width] duration-150 sm:block",
          rail ? "w-16" : "w-56",
        )}
      >
        <div className={cn("mb-4 flex items-center px-4", rail ? "justify-center" : "justify-between gap-2")}>
          {rail ? (
            <RegistrationMark animar className="text-sidebar-primary size-5 shrink-0" />
          ) : (
            <span className="flex items-center gap-2">
              <RegistrationMark animar className="text-sidebar-primary size-5 shrink-0" />
              <span className="font-heading text-xl leading-none font-bold tracking-tight">Sistema Psete</span>
            </span>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="text-sidebar-foreground/70 hover:text-sidebar-foreground size-7 shrink-0"
            onClick={alternarRail}
            title={rail ? "Expandir menu" : "Recolher menu"}
          >
            {rail ? <PanelLeft className="size-4" /> : <PanelLeftClose className="size-4" />}
          </Button>
        </div>
        <SidebarNav papel={papel} rail={rail} />
      </aside>
      <div className="flex flex-1 flex-col gap-3 overflow-hidden">
        <Topbar usuarioNome={usuarioNome} empresaNome={empresaNome} empresasDisponiveis={empresasDisponiveis} />
        <main className="bg-card ring-foreground/10 flex-1 overflow-y-auto rounded-2xl p-6 shadow-sm ring-1">
          {children}
        </main>
      </div>
    </div>
  );
}
