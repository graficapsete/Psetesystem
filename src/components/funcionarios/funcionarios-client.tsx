"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { KeyRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useFuncionarios, useToggleFuncionarioAtivo, type FuncionarioListItem } from "@/hooks/use-funcionarios";
import { useRedefinirSenhaFuncionario } from "@/hooks/use-conta";
import { resetarSenhaSchema, type ResetarSenhaInput } from "@/lib/validators/conta.schema";
import { FuncionarioFormDialog } from "@/components/funcionarios/funcionario-form-dialog";

export function FuncionariosClient({ initialData }: { initialData: FuncionarioListItem[] }) {
  const { data: funcionarios = initialData } = useFuncionarios();
  const toggleAtivo = useToggleFuncionarioAtivo();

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
          <h1 className="text-2xl font-semibold">Funcionários</h1>
          <p className="text-muted-foreground">Cadastro de funcionários e vendedores</p>
        </div>
        <FuncionarioFormDialog />
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nome</TableHead>
            <TableHead>Cargo</TableHead>
            <TableHead>Contato</TableHead>
            <TableHead>Comissão</TableHead>
            <TableHead>Acesso</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {funcionarios.map((f) => (
            <TableRow key={f.id}>
              <TableCell className="font-medium">{f.nome}</TableCell>
              <TableCell>{f.cargo ?? "—"}</TableCell>
              <TableCell>{f.telefone ?? f.email ?? "—"}</TableCell>
              <TableCell>{f.percentualComissao != null ? `${f.percentualComissao}%` : "—"}</TableCell>
              <TableCell>
                {f.usuario ? (
                  <Badge variant="secondary">{f.usuario.email}</Badge>
                ) : (
                  <span className="text-muted-foreground text-xs">sem login</span>
                )}
              </TableCell>
              <TableCell>
                <Badge variant={f.ativo ? "default" : "outline"}>{f.ativo ? "Ativo" : "Inativo"}</Badge>
              </TableCell>
              <TableCell className="flex justify-end gap-2">
                {f.usuario && <RedefinirSenhaDialog funcionarioId={f.id} nome={f.nome} />}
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

const VAZIO: ResetarSenhaInput = { novaSenha: "", confirmarSenha: "" };

function RedefinirSenhaDialog({ funcionarioId, nome }: { funcionarioId: string; nome: string }) {
  const [open, setOpen] = useState(false);
  const redefinir = useRedefinirSenhaFuncionario(funcionarioId);
  const form = useForm<ResetarSenhaInput>({ resolver: zodResolver(resetarSenhaSchema), defaultValues: VAZIO });

  async function onSubmit(values: ResetarSenhaInput) {
    try {
      await redefinir.mutateAsync(values);
      toast.success(`Senha de "${nome}" redefinida`);
      form.reset(VAZIO);
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (v) form.reset(VAZIO);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <KeyRound className="size-3.5" />
          Redefinir senha
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Redefinir senha de {nome}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
            <FormField
              control={form.control}
              name="novaSenha"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nova senha</FormLabel>
                  <FormControl>
                    <Input type="password" autoComplete="new-password" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="confirmarSenha"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Confirmar nova senha</FormLabel>
                  <FormControl>
                    <Input type="password" autoComplete="new-password" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="submit" disabled={redefinir.isPending}>
                {redefinir.isPending ? "Salvando..." : "Redefinir senha"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
