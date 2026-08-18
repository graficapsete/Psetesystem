"use client";

import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useFuncionarios, useToggleFuncionarioAtivo, type FuncionarioListItem } from "@/hooks/use-funcionarios";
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
