"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { atividadeSchema, type AtividadeInput } from "@/lib/validators/crm.schema";
import { useAddAtividade, useOportunidade } from "@/hooks/use-crm";

const TIPOS = [
  { value: "LIGACAO", label: "Ligação" },
  { value: "REUNIAO", label: "Reunião" },
  { value: "TAREFA", label: "Tarefa" },
  { value: "EMAIL", label: "E-mail" },
];

export function OportunidadeDetalheDialog({
  oportunidadeId,
  onOpenChange,
}: {
  oportunidadeId: string | null;
  onOpenChange: (open: boolean) => void;
}) {
  const { data: oportunidade } = useOportunidade(oportunidadeId);
  const adicionar = useAddAtividade(oportunidadeId ?? "");

  const form = useForm<AtividadeInput>({
    resolver: zodResolver(atividadeSchema),
    defaultValues: { tipo: "LIGACAO", descricao: "", dataPrevista: "" },
  });

  async function onSubmit(values: AtividadeInput) {
    try {
      await adicionar.mutateAsync(values);
      toast.success("Atividade adicionada");
      form.reset({ tipo: "LIGACAO", descricao: "", dataPrevista: "" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  return (
    <Dialog open={!!oportunidadeId} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{oportunidade?.titulo ?? "Oportunidade"}</DialogTitle>
        </DialogHeader>
        {oportunidade && (
          <div className="grid gap-4">
            <div className="text-sm">
              <div>
                <span className="text-muted-foreground">Lead: </span>
                {oportunidade.lead.nome}
              </div>
              {oportunidade.lead.telefone && (
                <div>
                  <span className="text-muted-foreground">Telefone: </span>
                  {oportunidade.lead.telefone}
                </div>
              )}
              {oportunidade.lead.email && (
                <div>
                  <span className="text-muted-foreground">E-mail: </span>
                  {oportunidade.lead.email}
                </div>
              )}
            </div>

            <div>
              <h4 className="mb-2 text-sm font-semibold">Atividades</h4>
              <div className="grid gap-2">
                {oportunidade.atividades.length === 0 && (
                  <p className="text-muted-foreground text-sm">Nenhuma atividade registrada.</p>
                )}
                {oportunidade.atividades.map((a) => (
                  <div key={a.id} className="flex items-center justify-between rounded-md border p-2 text-sm">
                    <div>
                      <Badge variant="outline" className="mr-2">
                        {TIPOS.find((t) => t.value === a.tipo)?.label ?? a.tipo}
                      </Badge>
                      {a.descricao}
                    </div>
                    {a.concluida && <Badge variant="secondary">concluída</Badge>}
                  </div>
                ))}
              </div>
            </div>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-3 border-t pt-4">
                <div className="grid grid-cols-2 gap-3">
                  <FormField
                    control={form.control}
                    name="tipo"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Tipo</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger className="w-full">
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {TIPOS.map((t) => (
                              <SelectItem key={t.value} value={t.value}>
                                {t.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="dataPrevista"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Data prevista</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="descricao"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Descrição</FormLabel>
                      <FormControl>
                        <Input placeholder="Ligar para confirmar orçamento..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" size="sm" disabled={adicionar.isPending} className="w-fit">
                  <Plus className="size-3.5" />
                  {adicionar.isPending ? "Salvando..." : "Adicionar atividade"}
                </Button>
              </form>
            </Form>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
