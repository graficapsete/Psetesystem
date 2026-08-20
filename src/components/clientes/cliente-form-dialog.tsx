"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { CnpjLookupButton } from "@/components/ui/cnpj-lookup-button";
import type { CnpjDados } from "@/hooks/use-cnpj-lookup";
import { clienteSchema, type ClienteEnderecoInput, type ClienteInput } from "@/lib/validators/cliente.schema";
import { useCreateCliente, useUpdateCliente, type ClienteListItem } from "@/hooks/use-clientes";

const VAZIO: ClienteInput = {
  tipoPessoa: "JURIDICA",
  nome: "",
  documento: "",
  email: "",
  telefone: "",
  celular: "",
  classificacao: undefined,
  origem: "",
  observacoes: "",
};

function paraInput(cliente: ClienteListItem): ClienteInput {
  return {
    tipoPessoa: cliente.tipoPessoa as ClienteInput["tipoPessoa"],
    nome: cliente.nome,
    documento: cliente.documento,
    email: cliente.email ?? "",
    telefone: cliente.telefone ?? "",
    celular: cliente.celular ?? "",
    classificacao: cliente.classificacao ?? undefined,
    origem: cliente.origem ?? "",
    observacoes: cliente.observacoes ?? "",
  };
}

export function ClienteFormDialog({ trigger, cliente }: { trigger: React.ReactNode; cliente?: ClienteListItem }) {
  const [open, setOpen] = useState(false);
  const [enderecoBusca, setEnderecoBusca] = useState<Omit<ClienteEnderecoInput, "tipo"> | null>(null);
  const criar = useCreateCliente();
  const atualizar = useUpdateCliente(cliente?.id ?? "");
  const salvando = criar.isPending || atualizar.isPending;

  const form = useForm<ClienteInput>({
    resolver: zodResolver(clienteSchema),
    defaultValues: cliente ? paraInput(cliente) : VAZIO,
  });

  const tipoPessoa = form.watch("tipoPessoa");
  const documento = form.watch("documento");

  useEffect(() => {
    if (open) {
      form.reset(cliente ? paraInput(cliente) : VAZIO);
      setEnderecoBusca(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function aplicarDadosCnpj(dados: CnpjDados) {
    form.setValue("nome", dados.razaoSocial || dados.nomeFantasia);
    if (dados.email) form.setValue("email", dados.email);
    if (dados.telefone) form.setValue("telefone", dados.telefone);
    if (dados.logradouro) {
      setEnderecoBusca({
        logradouro: dados.logradouro,
        numero: dados.numero,
        complemento: dados.complemento,
        bairro: dados.bairro,
        cidade: dados.cidade,
        uf: dados.uf,
        cep: dados.cep,
      });
    }
  }

  async function onSubmit(values: ClienteInput) {
    try {
      if (cliente) {
        await atualizar.mutateAsync(values);
        toast.success("Cliente atualizado");
      } else {
        const novo = await criar.mutateAsync(values);
        if (enderecoBusca) {
          try {
            await fetch(`/api/clientes/${novo.id}/enderecos`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ tipo: "COBRANCA", ...enderecoBusca }),
            });
          } catch {
            // endereço é complementar — não bloqueia o cadastro do cliente
          }
        }
        toast.success("Cliente cadastrado");
      }
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{cliente ? "Editar cliente" : "Novo cliente"}</DialogTitle>
          <DialogDescription>
            {cliente ? "Atualize os dados cadastrais do cliente." : "Cadastre um novo cliente (pessoa física ou jurídica)."}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
            <FormField
              control={form.control}
              name="tipoPessoa"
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
                      <SelectItem value="JURIDICA">Pessoa jurídica</SelectItem>
                      <SelectItem value="FISICA">Pessoa física</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="nome"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nome / Razão social</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="documento"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>CPF / CNPJ</FormLabel>
                  <div className="flex gap-2">
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    {tipoPessoa === "JURIDICA" && (
                      <CnpjLookupButton cnpj={documento} onResult={aplicarDadosCnpj} />
                    )}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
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
            </div>
            <div className="grid grid-cols-3 gap-4">
              <FormField
                control={form.control}
                name="celular"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Celular</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="classificacao"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Classificação</FormLabel>
                    <Select
                      onValueChange={(v) => field.onChange(v === "0" ? undefined : Number(v))}
                      value={field.value ? String(field.value) : "0"}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="0">—</SelectItem>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <SelectItem key={n} value={String(n)}>
                            {"★".repeat(n)}
                            {"☆".repeat(5 - n)}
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
                name="origem"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Origem</FormLabel>
                    <FormControl>
                      <Input placeholder="Carteira, Indicação..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="observacoes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Observações</FormLabel>
                  <FormControl>
                    <Textarea rows={3} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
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
