"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Plus, Trash2, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { CurrencyInput } from "@/components/precificacao/currency-input";
import { atividadeSchema, oportunidadeUpdateSchema, type AtividadeInput, type OportunidadeUpdateInput } from "@/lib/validators/crm.schema";
import {
  useAddAtividade,
  useOportunidade,
  useUpdateOportunidade,
  useMarcarOportunidadePerdida,
  useToggleAtividadeConcluida,
  useDeleteAtividade,
} from "@/hooks/use-crm";
import { useFuncionarios } from "@/hooks/use-funcionarios";
import { useIniciarConversa } from "@/hooks/use-whatsapp";
import { cn } from "@/lib/utils";

const TIPOS = [
  { value: "LIGACAO", label: "Ligação" },
  { value: "REUNIAO", label: "Reunião" },
  { value: "TAREFA", label: "Tarefa" },
  { value: "EMAIL", label: "E-mail" },
];

const SEM_VENDEDOR = "__sem_vendedor__";

export function OportunidadeDetalheDialog({
  oportunidadeId,
  onOpenChange,
}: {
  oportunidadeId: string | null;
  onOpenChange: (open: boolean) => void;
}) {
  const { data: oportunidade } = useOportunidade(oportunidadeId);

  return (
    <Dialog open={!!oportunidadeId} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{oportunidade?.titulo ?? "Oportunidade"}</DialogTitle>
        </DialogHeader>
        {oportunidade && <OportunidadeDetalheConteudo oportunidade={oportunidade} onOpenChange={onOpenChange} />}
      </DialogContent>
    </Dialog>
  );
}

function OportunidadeDetalheConteudo({
  oportunidade,
  onOpenChange,
}: {
  oportunidade: NonNullable<ReturnType<typeof useOportunidade>["data"]>;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const { data: funcionarios = [] } = useFuncionarios();
  const atualizar = useUpdateOportunidade(oportunidade.id);
  const marcarPerdida = useMarcarOportunidadePerdida(oportunidade.id);
  const adicionar = useAddAtividade(oportunidade.id);
  const toggleConcluida = useToggleAtividadeConcluida(oportunidade.id);
  const excluirAtividade = useDeleteAtividade(oportunidade.id);
  const iniciarConversa = useIniciarConversa();

  const [motivoPerda, setMotivoPerda] = useState("");
  const [mostrarMotivo, setMostrarMotivo] = useState(false);

  const editForm = useForm<OportunidadeUpdateInput>({
    resolver: zodResolver(oportunidadeUpdateSchema),
    defaultValues: {
      titulo: oportunidade.titulo,
      valorEstimadoCentavos: oportunidade.valorEstimadoCentavos ?? undefined,
      vendedorId: oportunidade.vendedor?.id ?? "",
    },
  });

  useEffect(() => {
    editForm.reset({
      titulo: oportunidade.titulo,
      valorEstimadoCentavos: oportunidade.valorEstimadoCentavos ?? undefined,
      vendedorId: oportunidade.vendedor?.id ?? "",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [oportunidade.id]);

  const atividadeForm = useForm<AtividadeInput>({
    resolver: zodResolver(atividadeSchema),
    defaultValues: { tipo: "LIGACAO", descricao: "", dataPrevista: "" },
  });

  async function onSalvarOportunidade(values: OportunidadeUpdateInput) {
    try {
      await atualizar.mutateAsync(values);
      toast.success("Oportunidade atualizada");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  async function onMarcarPerdida() {
    if (!motivoPerda.trim()) return;
    try {
      await marcarPerdida.mutateAsync(motivoPerda.trim());
      toast.success("Oportunidade marcada como perdida");
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  async function onIniciarConversa() {
    if (!oportunidade.lead.telefone) return;
    try {
      await iniciarConversa.mutateAsync({ telefone: oportunidade.lead.telefone, leadId: oportunidade.lead.id });
      toast.success("Conversa iniciada");
      router.push("/crm/conversas");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao iniciar conversa");
    }
  }

  async function onSubmitAtividade(values: AtividadeInput) {
    try {
      await adicionar.mutateAsync(values);
      toast.success("Atividade adicionada");
      atividadeForm.reset({ tipo: "LIGACAO", descricao: "", dataPrevista: "" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  async function onToggleAtividade(id: string, concluida: boolean) {
    try {
      await toggleConcluida.mutateAsync({ id, concluida });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  async function onExcluirAtividade(id: string) {
    try {
      await excluirAtividade.mutateAsync(id);
      toast.success("Atividade excluída");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  return (
    <div className="grid gap-4">
      <div className="text-sm">
        <div>
          <span className="text-muted-foreground">Lead: </span>
          {oportunidade.lead.nome}
        </div>
        {oportunidade.lead.telefone && (
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Telefone: </span>
            {oportunidade.lead.telefone}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-6 gap-1 px-2 text-xs"
              disabled={iniciarConversa.isPending}
              onClick={onIniciarConversa}
            >
              <MessageCircle className="size-3" />
              Iniciar conversa
            </Button>
          </div>
        )}
        {oportunidade.lead.email && (
          <div>
            <span className="text-muted-foreground">E-mail: </span>
            {oportunidade.lead.email}
          </div>
        )}
      </div>

      {oportunidade.perdido ? (
        <div className="bg-destructive/5 border-destructive/30 rounded-md border p-3 text-sm">
          <Badge variant="destructive" className="mb-1">
            Perdida
          </Badge>
          <p className="text-muted-foreground">{oportunidade.motivoPerda}</p>
        </div>
      ) : (
        <Form {...editForm}>
          <form onSubmit={editForm.handleSubmit(onSalvarOportunidade)} className="grid gap-3 border-b pb-4">
            <FormField
              control={editForm.control}
              name="titulo"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Título</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={editForm.control}
                name="valorEstimadoCentavos"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Valor estimado (R$)</FormLabel>
                    <FormControl>
                      <CurrencyInput value={field.value} onChange={field.onChange} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="vendedorId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Vendedor</FormLabel>
                    <Select
                      onValueChange={(v) => field.onChange(v === SEM_VENDEDOR ? "" : v)}
                      value={field.value || SEM_VENDEDOR}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value={SEM_VENDEDOR}>Sem vendedor</SelectItem>
                        {funcionarios.map((f) => (
                          <SelectItem key={f.id} value={f.id}>
                            {f.nome}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <div className="flex items-center justify-between">
              {mostrarMotivo ? (
                <div className="flex flex-1 items-center gap-2">
                  <Input
                    placeholder="Motivo da perda..."
                    value={motivoPerda}
                    onChange={(e) => setMotivoPerda(e.target.value)}
                    className="h-8"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    disabled={!motivoPerda.trim() || marcarPerdida.isPending}
                    onClick={onMarcarPerdida}
                  >
                    Confirmar
                  </Button>
                  <Button type="button" size="sm" variant="ghost" onClick={() => setMostrarMotivo(false)}>
                    Cancelar
                  </Button>
                </div>
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:text-destructive"
                  onClick={() => setMostrarMotivo(true)}
                >
                  Marcar como perdida
                </Button>
              )}
              <Button type="submit" size="sm" disabled={atualizar.isPending}>
                {atualizar.isPending ? "Salvando..." : "Salvar"}
              </Button>
            </div>
          </form>
        </Form>
      )}

      <div>
        <h4 className="mb-2 text-sm font-semibold">Atividades</h4>
        <div className="grid gap-2">
          {oportunidade.atividades.length === 0 && (
            <p className="text-muted-foreground text-sm">Nenhuma atividade registrada.</p>
          )}
          {oportunidade.atividades.map((a) => (
            <div key={a.id} className="flex items-center justify-between rounded-md border p-2 text-sm">
              <div className="flex items-center gap-2">
                <Checkbox
                  checked={a.concluida}
                  onCheckedChange={(v) => onToggleAtividade(a.id, v === true)}
                  title="Marcar como concluída"
                />
                <Badge variant="outline">{TIPOS.find((t) => t.value === a.tipo)?.label ?? a.tipo}</Badge>
                <span className={cn(a.concluida && "text-muted-foreground line-through")}>{a.descricao}</span>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="text-muted-foreground hover:text-destructive size-7"
                onClick={() => onExcluirAtividade(a.id)}
              >
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          ))}
        </div>
      </div>

      <Form {...atividadeForm}>
        <form onSubmit={atividadeForm.handleSubmit(onSubmitAtividade)} className="grid gap-3 border-t pt-4">
          <div className="grid grid-cols-2 gap-3">
            <FormField
              control={atividadeForm.control}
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
              control={atividadeForm.control}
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
            control={atividadeForm.control}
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
  );
}
