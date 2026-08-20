"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Plus, Pencil, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useEmpresas, type EmpresaListItem } from "@/hooks/use-empresas";
import { EmpresaFormDialog } from "@/components/empresas/empresa-form-dialog";

export function EmpresasClient({
  initialData,
  empresaAtivaId,
}: {
  initialData: EmpresaListItem[];
  empresaAtivaId: string;
}) {
  const { data: empresas = initialData } = useEmpresas();
  const router = useRouter();
  const [trocandoId, setTrocandoId] = useState<string | null>(null);

  async function trocarEmpresa(id: string) {
    setTrocandoId(id);
    try {
      await fetch("/api/auth/empresa-ativa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ empresaId: id }),
      });
      router.refresh();
    } finally {
      setTrocandoId(null);
    }
  }

  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Empresas</h1>
          <p className="text-muted-foreground">Gerencie os CNPJs cadastrados no sistema</p>
        </div>
        <EmpresaFormDialog
          trigger={
            <Button>
              <Plus className="size-4" />
              Nova empresa
            </Button>
          }
        />
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nome fantasia</TableHead>
            <TableHead>CNPJ</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {empresas.map((empresa) => {
            const ativa = empresa.id === empresaAtivaId;
            return (
              <TableRow key={empresa.id}>
                <TableCell className="font-medium">
                  {empresa.nomeFantasia}
                  {ativa && (
                    <Badge variant="secondary" className="ml-2">
                      empresa ativa
                    </Badge>
                  )}
                </TableCell>
                <TableCell>{empresa.cnpj}</TableCell>
                <TableCell>
                  <Badge variant={empresa.ativo ? "default" : "outline"}>
                    {empresa.ativo ? "Ativa" : "Inativa"}
                  </Badge>
                </TableCell>
                <TableCell className="flex justify-end gap-2">
                  {!ativa && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={trocandoId !== null}
                      onClick={() => trocarEmpresa(empresa.id)}
                    >
                      Trocar para essa
                    </Button>
                  )}
                  {ativa && (
                    <>
                      <Button variant="outline" size="sm" asChild>
                        <a href="/api/backup" target="_blank" rel="noopener noreferrer">
                          <Download className="size-3.5" />
                          Exportar dados
                        </a>
                      </Button>
                      <EmpresaFormDialog
                        empresa={empresa}
                        trigger={
                          <Button variant="outline" size="sm">
                            <Pencil className="size-3.5" />
                            Editar
                          </Button>
                        }
                      />
                    </>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
