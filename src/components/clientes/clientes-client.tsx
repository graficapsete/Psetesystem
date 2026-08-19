"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, Pencil, Eye } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useClientes, useToggleClienteAtivo, type ClienteListItem } from "@/hooks/use-clientes";
import { ClienteFormDialog } from "@/components/clientes/cliente-form-dialog";

export function ClientesClient({ initialData }: { initialData: ClienteListItem[] }) {
  const { data: clientes = initialData } = useClientes();
  const toggleAtivo = useToggleClienteAtivo();
  const [busca, setBusca] = useState("");

  const filtrados = clientes.filter((c) => {
    const termo = busca.toLowerCase();
    return c.nome.toLowerCase().includes(termo) || c.documento.includes(termo);
  });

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
          <h1 className="text-2xl font-semibold">Clientes</h1>
          <p className="text-muted-foreground">Cadastro de clientes pessoa física e jurídica</p>
        </div>
        <ClienteFormDialog
          trigger={
            <Button>
              <Plus className="size-4" />
              Novo cliente
            </Button>
          }
        />
      </div>

      <Input
        placeholder="Buscar por nome ou documento..."
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        className="max-w-sm"
      />

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nome</TableHead>
            <TableHead>Tipo</TableHead>
            <TableHead>Documento</TableHead>
            <TableHead>Contato</TableHead>
            <TableHead>Origem</TableHead>
            <TableHead>Classificação</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtrados.map((cliente) => (
            <TableRow key={cliente.id}>
              <TableCell className="font-medium">{cliente.nome}</TableCell>
              <TableCell>{cliente.tipoPessoa === "JURIDICA" ? "Jurídica" : "Física"}</TableCell>
              <TableCell>{cliente.documento}</TableCell>
              <TableCell>{cliente.telefone ?? cliente.email ?? "—"}</TableCell>
              <TableCell>{cliente.origem ?? "—"}</TableCell>
              <TableCell>
                {cliente.classificacao ? (
                  <span className="text-amber-500" title={`${cliente.classificacao}/5`}>
                    {"★".repeat(cliente.classificacao)}
                    <span className="text-muted-foreground">{"★".repeat(5 - cliente.classificacao)}</span>
                  </span>
                ) : (
                  "—"
                )}
              </TableCell>
              <TableCell>
                <Badge variant={cliente.ativo ? "default" : "outline"}>
                  {cliente.ativo ? "Ativo" : "Inativo"}
                </Badge>
              </TableCell>
              <TableCell className="flex justify-end gap-2">
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/clientes/${cliente.id}`}>
                    <Eye className="size-3.5" />
                    Detalhes
                  </Link>
                </Button>
                <ClienteFormDialog
                  cliente={cliente}
                  trigger={
                    <Button variant="outline" size="sm">
                      <Pencil className="size-3.5" />
                    </Button>
                  }
                />
                <Button
                  variant="outline"
                  size="sm"
                  disabled={toggleAtivo.isPending}
                  onClick={() => alternarAtivo(cliente.id, cliente.ativo)}
                >
                  {cliente.ativo ? "Desativar" : "Reativar"}
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
