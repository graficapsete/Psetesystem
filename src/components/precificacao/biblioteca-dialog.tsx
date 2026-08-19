"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Check, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

/**
 * Dialog genérico de "biblioteca" — lista itens de um catálogo estático com
 * um botão "Adicionar" por item, usado para agilizar o cadastro em vez do
 * usuário digitar tudo manualmente. Reusado em Materiais, Máquinas, Serviços
 * e Templates, cada um passando seu próprio catálogo e ação de adicionar.
 */
export function BibliotecaDialog<T>({
  open,
  onOpenChange,
  titulo,
  descricao,
  itens,
  getNome,
  jaAdicionados,
  onAdicionar,
  renderDetalhe,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  titulo: string;
  descricao?: string;
  itens: T[];
  getNome: (item: T) => string;
  /** Nomes (lowercase) já cadastrados na empresa — desabilita "Adicionar" e mostra "Já adicionado". */
  jaAdicionados: Set<string>;
  onAdicionar: (item: T) => Promise<void>;
  renderDetalhe: (item: T) => React.ReactNode;
}) {
  const [pendente, setPendente] = useState<string | null>(null);

  async function adicionar(item: T) {
    const nome = getNome(item);
    setPendente(nome);
    try {
      await onAdicionar(item);
      toast.success(`"${nome}" adicionado`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    } finally {
      setPendente(null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          {descricao && <p className="text-muted-foreground text-sm">{descricao}</p>}
        </DialogHeader>
        <div className="grid max-h-[60vh] gap-2 overflow-y-auto">
          {itens.map((item) => {
            const nome = getNome(item);
            const jaExiste = jaAdicionados.has(nome.toLowerCase());
            return (
              <div key={nome} className="flex items-center justify-between gap-3 rounded-md border p-3">
                <div className="min-w-0">
                  <div className="truncate font-medium">{nome}</div>
                  <div className="text-muted-foreground text-xs">{renderDetalhe(item)}</div>
                </div>
                <Button
                  type="button"
                  variant={jaExiste ? "ghost" : "outline"}
                  size="sm"
                  disabled={jaExiste || pendente === nome}
                  onClick={() => adicionar(item)}
                  className="shrink-0"
                >
                  {jaExiste ? (
                    <>
                      <Check className="size-3.5" />
                      Já adicionado
                    </>
                  ) : (
                    <>
                      <Plus className="size-3.5" />
                      {pendente === nome ? "Adicionando..." : "Adicionar"}
                    </>
                  )}
                </Button>
              </div>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
