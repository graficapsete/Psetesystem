"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import {
  clienteContatoSchema,
  clienteEnderecoSchema,
  type ClienteContatoInput,
  type ClienteEnderecoInput,
} from "@/lib/validators/cliente.schema";
import {
  useAddContato,
  useAddEndereco,
  useCliente,
  useRemoveContato,
  useRemoveEndereco,
  type ClienteDetalhe,
} from "@/hooks/use-clientes";
import { ClienteFormDialog } from "@/components/clientes/cliente-form-dialog";

const TIPOS_ENDERECO = [
  { value: "COBRANCA", label: "Cobrança" },
  { value: "ENTREGA", label: "Entrega" },
  { value: "OUTRO", label: "Outro" },
];

export function ClienteDetalheClient({ cliente: inicial }: { cliente: ClienteDetalhe }) {
  const { data: cliente = inicial } = useCliente(inicial.id);

  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between">
        <div>
          <Button variant="ghost" size="sm" asChild className="mb-2 -ml-2">
            <Link href="/clientes">
              <ArrowLeft className="size-3.5" />
              Voltar
            </Link>
          </Button>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold">{cliente.nome}</h1>
            <Badge variant={cliente.ativo ? "default" : "outline"}>
              {cliente.ativo ? "Ativo" : "Inativo"}
            </Badge>
          </div>
          <p className="text-muted-foreground">
            {cliente.tipoPessoa === "JURIDICA" ? "Pessoa jurídica" : "Pessoa física"} · {cliente.documento}
            {cliente.celular && <> · {cliente.celular}</>}
            {cliente.origem && <> · Origem: {cliente.origem}</>}
          </p>
          {cliente.classificacao && (
            <p className="text-amber-500 text-sm">
              {"★".repeat(cliente.classificacao)}
              <span className="text-muted-foreground">{"★".repeat(5 - cliente.classificacao)}</span>
            </p>
          )}
        </div>
        <ClienteFormDialog cliente={cliente} trigger={<Button variant="outline">Editar dados</Button>} />
      </div>

      <ContatosCard cliente={cliente} />
      <EnderecosCard cliente={cliente} />
    </div>
  );
}

function ContatosCard({ cliente }: { cliente: ClienteDetalhe }) {
  const remover = useRemoveContato(cliente.id);

  async function excluir(id: string) {
    try {
      await remover.mutateAsync(id);
      toast.success("Contato removido");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle>Contatos</CardTitle>
        <NovoContatoDialog clienteId={cliente.id} />
      </CardHeader>
      <CardContent>
        {cliente.contatos.length === 0 ? (
          <p className="text-muted-foreground text-sm">Nenhum contato cadastrado.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Cargo</TableHead>
                <TableHead>Telefone</TableHead>
                <TableHead>E-mail</TableHead>
                <TableHead></TableHead>
                <TableHead className="text-right"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {cliente.contatos.map((contato) => (
                <TableRow key={contato.id}>
                  <TableCell className="font-medium">{contato.nome}</TableCell>
                  <TableCell>{contato.cargo ?? "—"}</TableCell>
                  <TableCell>{contato.telefone ?? "—"}</TableCell>
                  <TableCell>{contato.email ?? "—"}</TableCell>
                  <TableCell>{contato.principal && <Badge variant="secondary">principal</Badge>}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => excluir(contato.id)}>
                      <Trash2 className="size-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

function NovoContatoDialog({ clienteId }: { clienteId: string }) {
  const [open, setOpen] = useState(false);
  const adicionar = useAddContato(clienteId);
  const form = useForm<ClienteContatoInput>({
    resolver: zodResolver(clienteContatoSchema),
    defaultValues: { nome: "", cargo: "", telefone: "", email: "", principal: false },
  });

  async function onSubmit(values: ClienteContatoInput) {
    try {
      await adicionar.mutateAsync(values);
      toast.success("Contato adicionado");
      form.reset({ nome: "", cargo: "", telefone: "", email: "", principal: false });
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <Plus className="size-3.5" />
          Adicionar contato
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo contato</DialogTitle>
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
                name="cargo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Cargo</FormLabel>
                    <FormControl>
                      <Input {...field} />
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
              name="principal"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center gap-2 space-y-0">
                  <FormControl>
                    <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                  <FormLabel className="font-normal">Contato principal</FormLabel>
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="submit" disabled={adicionar.isPending}>
                {adicionar.isPending ? "Salvando..." : "Adicionar"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function EnderecosCard({ cliente }: { cliente: ClienteDetalhe }) {
  const remover = useRemoveEndereco(cliente.id);

  async function excluir(id: string) {
    try {
      await remover.mutateAsync(id);
      toast.success("Endereço removido");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle>Endereços</CardTitle>
        <NovoEnderecoDialog clienteId={cliente.id} />
      </CardHeader>
      <CardContent>
        {cliente.enderecos.length === 0 ? (
          <p className="text-muted-foreground text-sm">Nenhum endereço cadastrado.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tipo</TableHead>
                <TableHead>Endereço</TableHead>
                <TableHead>Cidade/UF</TableHead>
                <TableHead>CEP</TableHead>
                <TableHead className="text-right"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {cliente.enderecos.map((endereco) => (
                <TableRow key={endereco.id}>
                  <TableCell>
                    {TIPOS_ENDERECO.find((t) => t.value === endereco.tipo)?.label ?? endereco.tipo}
                  </TableCell>
                  <TableCell>
                    {endereco.logradouro}
                    {endereco.numero ? `, ${endereco.numero}` : ""}
                    {endereco.bairro ? ` - ${endereco.bairro}` : ""}
                  </TableCell>
                  <TableCell>
                    {endereco.cidade}/{endereco.uf}
                  </TableCell>
                  <TableCell>{endereco.cep ?? "—"}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => excluir(endereco.id)}>
                      <Trash2 className="size-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

function NovoEnderecoDialog({ clienteId }: { clienteId: string }) {
  const [open, setOpen] = useState(false);
  const adicionar = useAddEndereco(clienteId);
  const form = useForm<ClienteEnderecoInput>({
    resolver: zodResolver(clienteEnderecoSchema),
    defaultValues: {
      tipo: "COBRANCA",
      logradouro: "",
      numero: "",
      complemento: "",
      bairro: "",
      cidade: "",
      uf: "",
      cep: "",
    },
  });

  async function onSubmit(values: ClienteEnderecoInput) {
    try {
      await adicionar.mutateAsync(values);
      toast.success("Endereço adicionado");
      form.reset({
        tipo: "COBRANCA",
        logradouro: "",
        numero: "",
        complemento: "",
        bairro: "",
        cidade: "",
        uf: "",
        cep: "",
      });
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <Plus className="size-3.5" />
          Adicionar endereço
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo endereço</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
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
                      {TIPOS_ENDERECO.map((t) => (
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
              name="logradouro"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Logradouro</FormLabel>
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
                name="numero"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Número</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="complemento"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Complemento</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="bairro"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Bairro</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-3 gap-4">
              <FormField
                control={form.control}
                name="cidade"
                render={({ field }) => (
                  <FormItem className="col-span-2">
                    <FormLabel>Cidade</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="uf"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>UF</FormLabel>
                    <FormControl>
                      <Input maxLength={2} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="cep"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>CEP</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="submit" disabled={adicionar.isPending}>
                {adicionar.isPending ? "Salvando..." : "Adicionar"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

