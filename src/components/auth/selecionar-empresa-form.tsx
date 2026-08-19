"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface Empresa {
  id: string;
  nomeFantasia: string;
  papel: string;
}

export function SelecionarEmpresaForm({ empresas }: { empresas: Empresa[] }) {
  const router = useRouter();
  const [carregandoId, setCarregandoId] = useState<string | null>(null);

  async function selecionar(empresaId: string) {
    setCarregandoId(empresaId);
    try {
      const res = await fetch("/api/auth/empresa-ativa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ empresaId }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Não foi possível selecionar a empresa");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      toast.error("Erro ao conectar com o servidor");
    } finally {
      setCarregandoId(null);
    }
  }

  return (
    <Card className="bg-popover shadow-xl">
      <CardHeader>
        <CardTitle>Selecione a empresa</CardTitle>
        <CardDescription>Você tem acesso a mais de uma empresa (CNPJ)</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-2">
        {empresas.map((empresa) => (
          <Button
            key={empresa.id}
            variant="outline"
            className="justify-between"
            disabled={carregandoId !== null}
            onClick={() => selecionar(empresa.id)}
          >
            <span>{empresa.nomeFantasia}</span>
            <span className="text-muted-foreground text-xs">{empresa.papel}</span>
          </Button>
        ))}
      </CardContent>
    </Card>
  );
}
