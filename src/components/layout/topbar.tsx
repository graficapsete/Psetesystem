"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogOut, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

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
    <header className="flex h-14 items-center justify-between border-b px-4">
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

      <div className="flex items-center gap-3">
        <span className="text-muted-foreground text-sm">{usuarioNome}</span>
        <Button variant="ghost" size="icon" onClick={sair} title="Sair">
          <LogOut className="size-4" />
        </Button>
      </div>
    </header>
  );
}
