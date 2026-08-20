"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { CnpjLookupButton } from "@/components/ui/cnpj-lookup-button";
import type { CnpjDados } from "@/hooks/use-cnpj-lookup";
import { fornecedorSchema, type FornecedorInput } from "@/lib/validators/financeiro.schema";
import { useCreateFornecedor, useFornecedores, useToggleFornecedorAtivo, type Fornecedor } from "@/hooks/use-financeiro";

const VAZIO: FornecedorInput = { nome: "", documento: "", telefone: "", email: "" };

export function FornecedoresClient({ initialData }: { initialData: Fornecedor[] }) {
  const { data: fornecedores = initialData } = useFornecedores();
  const toggleAtivo = useToggleFornecedorAtivo();

  async function alternarAtivo(id: string, ativo: boolean) {
    try {
      await toggleAtivo.mutateAsync({ id, ativo: !ativo });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Fornecedores</h1>
          <p className="text-muted-foreground">Cadastro de fornecedores para contas a pagar</p>
        </div>
        <NovoFornecedorDialog />
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nome</TableHead>
            <TableHead>Documento</TableHead>
            <TableHead>Contato</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {fornecedores.map((f) => (
            <TableRow key={f.id}>
              <TableCell className="font-medium">{f.nome}</TableCell>
              <TableCell>{f.documento ?? "—"}</TableCell>
              <TableCell>{f.telefone ?? f.email ?? "—"}</TableCell>
              <TableCell>
                <Badge variant={f.ativo ? "default" : "outline"}>{f.ativo ? "Ativo" : "Inativo"}</Badge>
              </TableCell>
              <TableCell className="text-right">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={toggleAtivo.isPending}
                  onClick={() => alternarAtivo(f.id, f.ativo)}
                >
                  {f.ativo ? "Desativar" : "Reativar"}
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function NovoFornecedorDialog() {
  const [open, setOpen] = useState(false);
  const criar = useCreateFornecedor();
  const form = useForm<FornecedorInput>({ resolver: zodResolver(fornecedorSchema), defaultValues: VAZIO });
  const documento = form.watch("documento");

  useEffect(() => {
    if (open) form.reset(VAZIO);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function aplicarDadosCnpj(dados: CnpjDados) {
    form.setValue("nome", dados.razaoSocial || dados.nomeFantasia);
    if (dados.email) form.setValue("email", dados.email);
    if (dados.telefone) form.setValue("telefone", dados.telefone);
  }

  async function onSubmit(values: FornecedorInput) {
    try {
      await criar.mutateAsync(values);
      toast.success("Fornecedor cadastrado");
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="size-4" />
          Novo fornecedor
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo fornecedor</DialogTitle>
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
                    <CnpjLookupButton cnpj={documento ?? ""} onResult={aplicarDadosCnpj} />
                  </div>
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
            <DialogFooter>
              <Button type="submit" disabled={criar.isPending}>
                {criar.isPending ? "Salvando..." : "Salvar"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
