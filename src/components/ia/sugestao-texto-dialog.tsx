"use client";

import { useState } from "react";
import Link from "next/link";
import { Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useConfiguracaoIA } from "@/hooks/use-ia";

interface SugestaoTextoDialogProps<TResultado> {
  titulo: string;
  descricao: string;
  placeholder: string;
  aplicarLabel?: string;
  onGerar: (descricaoLivre: string) => Promise<TResultado>;
  renderPreview: (resultado: TResultado) => React.ReactNode;
  onAplicar: (resultado: TResultado) => void;
  triggerLabel?: string;
}

/** Botão "Sugerir com IA" genérico: abre um dialog com textarea, gera uma sugestão estruturada
 * e mostra um preview com botão de aplicar — nada é aplicado sem o usuário confirmar. */
export function SugestaoTextoDialog<TResultado>({
  titulo,
  descricao,
  placeholder,
  aplicarLabel = "Aplicar",
  onGerar,
  renderPreview,
  onAplicar,
  triggerLabel = "Sugerir com IA",
}: SugestaoTextoDialogProps<TResultado>) {
  const { data: config } = useConfiguracaoIA();
  const [aberto, setAberto] = useState(false);
  const [descricaoLivre, setDescricaoLivre] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [resultado, setResultado] = useState<TResultado | null>(null);

  const configurado = !!config?.ativo && !!config?.apiKeyConfigurada;

  function reset() {
    setDescricaoLivre("");
    setErro(null);
    setResultado(null);
    setCarregando(false);
  }

  async function gerar() {
    setCarregando(true);
    setErro(null);
    try {
      const dados = await onGerar(descricaoLivre);
      setResultado(dados);
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível gerar a sugestão agora.");
    } finally {
      setCarregando(false);
    }
  }

  function aplicar() {
    if (!resultado) return;
    onAplicar(resultado);
    setAberto(false);
    reset();
  }

  return (
    <Dialog
      open={aberto}
      onOpenChange={(v) => {
        setAberto(v);
        if (!v) reset();
      }}
    >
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
        ) : (
          <div className="grid gap-4">
            <Textarea
              value={descricaoLivre}
              onChange={(e) => setDescricaoLivre(e.target.value)}
              placeholder={placeholder}
              rows={4}
              disabled={carregando}
            />

            {erro && <p className="text-destructive text-sm">{erro}</p>}

            {resultado && <div className="border-border rounded-md border p-3">{renderPreview(resultado)}</div>}

            <DialogFooter className="gap-2 sm:justify-between">
              {!resultado ? (
                <Button
                  type="button"
                  onClick={gerar}
                  disabled={carregando || descricaoLivre.trim().length < 3}
                  className="w-fit"
                >
                  {carregando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                  Gerar sugestão
                </Button>
              ) : (
                <div className="flex gap-2">
                  <Button type="button" variant="ghost" onClick={reset}>
                    Descartar
                  </Button>
                  <Button type="button" onClick={aplicar}>
                    {aplicarLabel}
                  </Button>
                </div>
              )}
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
