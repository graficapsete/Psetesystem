"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { empresaSchema, REGIMES_TRIBUTARIOS, type EmpresaInput } from "@/lib/validators/empresa.schema";
import { useCreateEmpresa, useUpdateEmpresa, type EmpresaListItem } from "@/hooks/use-empresas";

const REGIME_LABEL: Record<(typeof REGIMES_TRIBUTARIOS)[number], string> = {
  MEI: "MEI",
  SIMPLES_NACIONAL: "Simples Nacional",
  LUCRO_PRESUMIDO: "Lucro Presumido",
  LUCRO_REAL: "Lucro Real",
};

const VAZIO: EmpresaInput = {
  razaoSocial: "",
  nomeFantasia: "",
  cnpj: "",
  email: "",
  telefone: "",
  endereco: "",
  regimeTributario: "",
  inscricaoEstadual: "",
  inscricaoMunicipal: "",
};

export function EmpresaFormDialog({
  trigger,
  empresa,
}: {
  trigger: React.ReactNode;
  empresa?: EmpresaListItem;
}) {
  const [open, setOpen] = useState(false);
  const criar = useCreateEmpresa();
  const atualizar = useUpdateEmpresa(empresa?.id ?? "");
  const salvando = criar.isPending || atualizar.isPending;

  const form = useForm<EmpresaInput>({
    resolver: zodResolver(empresaSchema),
    defaultValues: empresa
      ? {
          razaoSocial: empresa.razaoSocial,
          nomeFantasia: empresa.nomeFantasia,
          cnpj: empresa.cnpj,
          email: empresa.email ?? "",
          telefone: empresa.telefone ?? "",
          endereco: empresa.endereco ?? "",
          regimeTributario: (empresa.regimeTributario as EmpresaInput["regimeTributario"]) ?? "",
          inscricaoEstadual: empresa.inscricaoEstadual ?? "",
          inscricaoMunicipal: empresa.inscricaoMunicipal ?? "",
        }
      : VAZIO,
  });

  useEffect(() => {
    if (open) {
      form.reset(
        empresa
          ? {
              razaoSocial: empresa.razaoSocial,
              nomeFantasia: empresa.nomeFantasia,
              cnpj: empresa.cnpj,
              email: empresa.email ?? "",
              telefone: empresa.telefone ?? "",
              endereco: empresa.endereco ?? "",
              regimeTributario: (empresa.regimeTributario as EmpresaInput["regimeTributario"]) ?? "",
              inscricaoEstadual: empresa.inscricaoEstadual ?? "",
              inscricaoMunicipal: empresa.inscricaoMunicipal ?? "",
            }
          : VAZIO,
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const cnpj = form.watch("cnpj");

  function aplicarDadosCnpj(dados: CnpjDados) {
    form.setValue("razaoSocial", dados.razaoSocial);
    if (dados.nomeFantasia) form.setValue("nomeFantasia", dados.nomeFantasia);
    if (dados.email) form.setValue("email", dados.email);
    if (dados.telefone) form.setValue("telefone", dados.telefone);
    if (dados.logradouro) {
      const partes = [
        [dados.logradouro, dados.numero].filter(Boolean).join(", "),
        dados.complemento,
        dados.bairro,
        dados.cidade && dados.uf ? `${dados.cidade}/${dados.uf}` : dados.cidade,
        dados.cep ? `CEP ${dados.cep}` : "",
      ].filter(Boolean);
      form.setValue("endereco", partes.join(" - "));
    }
    if (dados.mei) form.setValue("regimeTributario", "MEI");
    else if (dados.simples) form.setValue("regimeTributario", "SIMPLES_NACIONAL");
  }

  async function onSubmit(values: EmpresaInput) {
    try {
      if (empresa) {
        await atualizar.mutateAsync(values);
        toast.success("Empresa atualizada");
      } else {
        await criar.mutateAsync(values);
        toast.success("Empresa criada — troque para ela no topo da tela para começar a usá-la");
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
          <DialogTitle>{empresa ? "Editar empresa" : "Nova empresa"}</DialogTitle>
          <DialogDescription>
            {empresa
              ? "Atualize os dados cadastrais desta empresa."
              : "Cadastre um novo CNPJ. Você se torna administrador dessa empresa automaticamente."}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
            <FormField
              control={form.control}
              name="razaoSocial"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Razão social</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="nomeFantasia"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nome fantasia</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="cnpj"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>CNPJ</FormLabel>
                  <div className="flex gap-2">
                    <FormControl>
                      <Input placeholder="00.000.000/0000-00" {...field} />
                    </FormControl>
                    <CnpjLookupButton cnpj={cnpj} onResult={aplicarDadosCnpj} />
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
            <FormField
              control={form.control}
              name="endereco"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Endereço</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="regimeTributario"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Regime tributário</FormLabel>
                  <Select
                    onValueChange={(v) => field.onChange(v === "NENHUM" ? "" : v)}
                    value={field.value || "NENHUM"}
                  >
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="NENHUM">Não informado</SelectItem>
                      {REGIMES_TRIBUTARIOS.map((r) => (
                        <SelectItem key={r} value={r}>
                          {REGIME_LABEL[r]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="inscricaoEstadual"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Inscrição estadual</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="inscricaoMunicipal"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Inscrição municipal</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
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
