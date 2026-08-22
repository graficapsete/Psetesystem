"use client";

import { useState } from "react";
import Link from "next/link";
import { Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useConfiguracaoIA } from "@/hooks/use-ia";

interface ResumoIaDialogProps {
  titulo: string;
  descricao: string;
  onGerar: () => Promise<{ resumo: string }>;
  triggerLabel?: string;
}

/** Botão de resumo com IA, só leitura: gera um texto a partir do estado atual da tela e mostra
 * num dialog. Nunca grava nada no banco. */
export function ResumoIaDialog({ titulo, descricao, onGerar, triggerLabel = "Resumo com IA" }: ResumoIaDialogProps) {
  const { data: config } = useConfiguracaoIA();
  const [aberto, setAberto] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [resumo, setResumo] = useState<string | null>(null);

  const configurado = !!config?.ativo && !!config?.apiKeyConfigurada;

  async function abrir(v: boolean) {
    setAberto(v);
    if (!v || !configurado) return;
    if (resumo) return;
    setCarregando(true);
    setErro(null);
    try {
      const dados = await onGerar();
      setResumo(dados.resumo);
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível gerar o resumo agora.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <Dialog open={aberto} onOpenChange={abrir}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          <Sparkles className="h-4 w-4" />
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          <DialogDescription>{descricao}</DialogDescription>
        </DialogHeader>

        {!configurado ? (
          <p className="text-muted-foreground text-sm">
            A assistência de IA ainda não está configurada.{" "}
            <Link href="/configuracoes/ia" className="text-primary underline">
              Configure em Configurações › Assistência de IA
            </Link>
            .
          </p>
        ) : carregando ? (
          <div className="text-muted-foreground flex items-center gap-2 text-sm">
            <Loader2 className="h-4 w-4 animate-spin" />
            Gerando resumo...
          </div>
        ) : erro ? (
          <p className="text-destructive text-sm">{erro}</p>
        ) : (
          <p className="text-sm whitespace-pre-wrap">{resumo}</p>
        )}
      </DialogContent>
    </Dialog>
  );
}
