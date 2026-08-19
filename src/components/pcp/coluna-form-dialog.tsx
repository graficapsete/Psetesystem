"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { kanbanColunaSchema, type KanbanColunaInput } from "@/lib/validators/kanban-coluna.schema";
import { useCriarColuna, useAtualizarColuna, useExcluirColuna, type KanbanColunaItem } from "@/hooks/use-pcp";
import { cn } from "@/lib/utils";

const CORES = [
  { label: "Vermelho", valor: "#ef4444" },
  { label: "Laranja", valor: "#f97316" },
  { label: "Âmbar", valor: "#f59e0b" },
  { label: "Amarelo", valor: "#eab308" },
  { label: "Verde", valor: "#22c55e" },
  { label: "Esmeralda", valor: "#10b981" },
  { label: "Azul", valor: "#3b82f6" },
  { label: "Índigo", valor: "#6366f1" },
  { label: "Violeta", valor: "#8b5cf6" },
  { label: "Rosa", valor: "#ec4899" },
  { label: "Cinza", valor: "#64748b" },
];

const VAZIO: KanbanColunaInput = { nome: "", cor: "", wipLimit: undefined };

export function ColunaFormDialog({
  coluna,
  open,
  onOpenChange,
}: {
  /** null = criando uma coluna nova; objeto = editando uma existente. */
  coluna?: KanbanColunaItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const criar = useCriarColuna();
  const atualizar = useAtualizarColuna();
  const excluir = useExcluirColuna();
  const form = useForm<KanbanColunaInput>({ resolver: zodResolver(kanbanColunaSchema), defaultValues: VAZIO });

  useEffect(() => {
    if (open) {
      form.reset(
        coluna ? { nome: coluna.nome, cor: coluna.cor ?? "", wipLimit: coluna.wipLimit ?? undefined } : VAZIO,
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, coluna]);

  async function onSubmit(values: KanbanColunaInput) {
    try {
      if (coluna) {
        await atualizar.mutateAsync({ id: coluna.id, ...values });
        toast.success("Coluna atualizada");
      } else {
        await criar.mutateAsync(values);
        toast.success("Coluna criada");
      }
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  async function onExcluir() {
    if (!coluna) return;
    try {
      await excluir.mutateAsync(coluna.id);
      toast.success("Coluna excluída");
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  const salvando = criar.isPending || atualizar.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{coluna ? "Editar coluna" : "Nova coluna"}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
            <FormField
              control={form.control}
              name="nome"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nome</FormLabel>
                  <FormControl>
                    <Input placeholder="Ex.: Aguardando arte, Impressão..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="cor"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Cor</FormLabel>
                  <FormControl>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className={cn(
                          "text-muted-foreground bg-muted flex size-7 items-center justify-center rounded-full border text-xs",
                          !field.value && "ring-ring ring-offset-background ring-2 ring-offset-2",
                        )}
                        onClick={() => field.onChange("")}
                        title="Sem cor"
                      >
                        —
                      </button>
                      {CORES.map((c) => (
                        <button
                          key={c.valor}
                          type="button"
                          className={cn(
                            "size-7 rounded-full border",
                            field.value === c.valor && "ring-ring ring-offset-background ring-2 ring-offset-2",
                          )}
                          style={{ backgroundColor: c.valor }}
                          onClick={() => field.onChange(c.valor)}
                          title={c.label}
                        />
                      ))}
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="wipLimit"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Limite de OS simultâneas (opcional)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min="1"
                      placeholder="Sem limite"
                      value={field.value ?? ""}
                      onChange={(e) => field.onChange(e.target.value === "" ? undefined : e.target.value)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter className="sm:justify-between">
              {coluna ? (
                <Button
                  type="button"
                  variant="ghost"
                  className="text-destructive hover:text-destructive"
                  disabled={excluir.isPending}
                  onClick={onExcluir}
                >
                  <Trash2 className="size-3.5" />
                  Excluir coluna
                </Button>
              ) : (
                <span />
              )}
              <Button type="submit" disabled={salvando}>
                {salvando ? "Salvando..." : "Salvar"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
