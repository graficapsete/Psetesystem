"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { CurrencyInput } from "@/components/precificacao/currency-input";
import { leadSchema, type LeadInput } from "@/lib/validators/crm.schema";
import { useCreateLead, useUpdateLead, useDeleteLead, useLeads, type Lead } from "@/hooks/use-crm";
import { useIniciarConversa } from "@/hooks/use-whatsapp";

const ORIGENS = [
  { value: "INDICACAO", label: "Indicação" },
  { value: "SITE", label: "Site" },
  { value: "WHATSAPP", label: "WhatsApp" },
  { value: "TELEFONE", label: "Telefone" },
  { value: "INSTAGRAM", label: "Instagram" },
  { value: "OUTRO", label: "Outro" },
];

const VAZIO: LeadInput = {
  nome: "",
  telefone: "",
  email: "",
  origem: "OUTRO",
  criarOportunidade: true,
  titulo: "",
  valorEstimadoCentavos: undefined,
};

export function LeadsClient({ initialData }: { initialData: Lead[] }) {
  const { data: leads = initialData } = useLeads();
  const [leadEditando, setLeadEditando] = useState<Lead | null>(null);
  const [criando, setCriando] = useState(false);
  const iniciarConversa = useIniciarConversa();
  const router = useRouter();

  async function handleIniciarConversa(lead: Lead) {
    if (!lead.telefone) return;
    try {
      await iniciarConversa.mutateAsync({ telefone: lead.telefone, leadId: lead.id });
      toast.success("Conversa iniciada");
      router.push("/crm/conversas");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao iniciar conversa");
    }
  }

  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Leads</h1>
          <p className="text-muted-foreground">
            Contatos captados. <Link href="/crm/pipeline" className="underline">Ver pipeline de vendas</Link>
          </p>
        </div>
        <Button onClick={() => setCriando(true)}>
          <Plus className="size-4" />
          Novo lead
        </Button>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nome</TableHead>
            <TableHead>Contato</TableHead>
            <TableHead>Origem</TableHead>
            <TableHead>No pipeline</TableHead>
            <TableHead>Criado em</TableHead>
            <TableHead className="text-right">Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {leads.map((lead) => (
            <TableRow key={lead.id}>
              <TableCell className="font-medium">{lead.nome}</TableCell>
              <TableCell>{lead.telefone ?? lead.email ?? "—"}</TableCell>
              <TableCell>{ORIGENS.find((o) => o.value === lead.origem)?.label ?? lead.origem}</TableCell>
              <TableCell>
                {lead.oportunidades.length > 0 ? (
                  <Badge variant="secondary">sim</Badge>
                ) : (
                  <span className="text-muted-foreground text-xs">não</span>
                )}
              </TableCell>
              <TableCell>{new Date(lead.criadoEm).toLocaleDateString("pt-BR")}</TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-1">
                  {lead.telefone && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      title="Iniciar conversa no WhatsApp"
                      disabled={iniciarConversa.isPending}
                      onClick={() => handleIniciarConversa(lead)}
                    >
                      <MessageCircle className="size-3.5" />
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8"
                    title="Editar lead"
                    onClick={() => setLeadEditando(lead)}
                  >
                    <Pencil className="size-3.5" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <LeadFormDialog open={criando} onOpenChange={setCriando} />
      <LeadFormDialog
        lead={leadEditando}
        open={!!leadEditando}
        onOpenChange={(open) => !open && setLeadEditando(null)}
      />
    </div>
  );
}

function LeadFormDialog({
  lead,
  open,
  onOpenChange,
}: {
  /** ausente/null = criando um lead novo; presente = editando um existente. */
  lead?: Lead | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const criar = useCreateLead();
  const atualizar = useUpdateLead();
  const excluir = useDeleteLead();
  const form = useForm<LeadInput>({
    resolver: zodResolver(leadSchema),
    defaultValues: VAZIO,
  });
  const criarOportunidade = form.watch("criarOportunidade");

  useEffect(() => {
    if (open) {
      form.reset(
        lead
          ? { ...VAZIO, nome: lead.nome, telefone: lead.telefone ?? "", email: lead.email ?? "", origem: lead.origem as LeadInput["origem"] }
          : VAZIO,
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, lead]);

  async function onSubmit(values: LeadInput) {
    try {
      if (lead) {
        await atualizar.mutateAsync({
          id: lead.id,
          nome: values.nome,
          telefone: values.telefone,
          email: values.email,
          origem: values.origem,
        });
        toast.success("Lead atualizado");
      } else {
        await criar.mutateAsync(values);
        toast.success("Lead cadastrado");
      }
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  async function onExcluir() {
    if (!lead) return;
    try {
      await excluir.mutateAsync(lead.id);
      toast.success("Lead excluído");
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
          <DialogTitle>{lead ? "Editar lead" : "Novo lead"}</DialogTitle>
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
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="telefone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Telefone</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>E-mail</FormLabel>
                    <FormControl>
                      <Input type="email" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="origem"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Origem</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {ORIGENS.map((o) => (
                        <SelectItem key={o.value} value={o.value}>
                          {o.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {!lead && (
              <>
                <FormField
                  control={form.control}
                  name="criarOportunidade"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center gap-2 space-y-0">
                      <FormControl>
                        <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                      <FormLabel className="font-normal">Criar oportunidade no pipeline de vendas</FormLabel>
                    </FormItem>
                  )}
                />

                {criarOportunidade && (
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="titulo"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Título da oportunidade</FormLabel>
                          <FormControl>
                            <Input placeholder="(usa o nome do lead se vazio)" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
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
                  </div>
                )}
              </>
            )}

            <DialogFooter className="sm:justify-between">
              {lead ? (
                <Button
                  type="button"
                  variant="ghost"
                  className="text-destructive hover:text-destructive"
                  disabled={excluir.isPending}
                  onClick={onExcluir}
                >
                  <Trash2 className="size-3.5" />
                  Excluir lead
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
