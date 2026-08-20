"use client";

import { useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, ChevronRight, Factory } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

interface Coluna {
  id: string;
  nome: string;
}

interface OsPublicaDados {
  numero: number;
  empresaNome: string;
  clienteNome: string;
  orcamentoNumero: number;
  colunaAtualId: string;
  colunaAtualNome: string;
  colunas: Coluna[];
  funcionarios: { id: string; nome: string }[];
}

export function OsPublicaClient({ token, dados: inicial }: { token: string; dados: OsPublicaDados }) {
  const [dados, setDados] = useState(inicial);
  const [funcionarioId, setFuncionarioId] = useState("");
  const [enviando, setEnviando] = useState<string | null>(null);

  async function trocarStatus(coluna: Coluna) {
    if (!funcionarioId) {
      toast.error("Selecione quem está atualizando antes");
      return;
    }
    if (coluna.id === dados.colunaAtualId) return;

    setEnviando(coluna.id);
    try {
      const res = await fetch(`/api/publico/ordens/${token}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ funcionarioId, colunaId: coluna.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Não foi possível atualizar o status");
        return;
      }
      setDados((d) => ({ ...d, colunaAtualId: coluna.id, colunaAtualNome: coluna.nome }));
      toast.success(`Status atualizado para "${coluna.nome}"`);
    } catch {
      toast.error("Erro ao conectar com o servidor");
    } finally {
      setEnviando(null);
    }
  }

  return (
    <div className="flex min-h-svh items-start justify-center bg-muted/40 p-4 sm:items-center">
      <div className="w-full max-w-sm">
        <Card>
          <CardHeader className="text-center">
            <Factory className="text-muted-foreground mx-auto size-8" />
            <CardTitle className="text-2xl">OS #{dados.numero}</CardTitle>
            <CardDescription>
              {dados.clienteNome} · {dados.empresaNome}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="bg-muted rounded-lg p-3 text-center">
              <div className="text-muted-foreground text-xs">Etapa atual</div>
              <div className="text-lg font-semibold">{dados.colunaAtualNome}</div>
            </div>

            <div className="grid gap-1.5">
              <label className="text-sm font-medium">Quem está atualizando?</label>
              <Select value={funcionarioId} onValueChange={setFuncionarioId}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Selecione seu nome" />
                </SelectTrigger>
                <SelectContent>
                  {dados.funcionarios.map((f) => (
                    <SelectItem key={f.id} value={f.id}>
                      {f.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <span className="text-sm font-medium">Mover para</span>
              {dados.colunas.map((coluna) => {
                const atual = coluna.id === dados.colunaAtualId;
                return (
                  <Button
                    key={coluna.id}
                    variant={atual ? "secondary" : "outline"}
                    className={cn("h-12 justify-between text-base", atual && "cursor-default")}
                    disabled={atual || enviando !== null}
                    onClick={() => trocarStatus(coluna)}
                  >
                    {coluna.nome}
                    {atual ? <CheckCircle2 className="size-5" /> : <ChevronRight className="size-5" />}
                  </Button>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
