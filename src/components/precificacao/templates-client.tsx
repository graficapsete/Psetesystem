"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Plus, Settings2, Library, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { produtoTemplateSchema, type ProdutoTemplateInput } from "@/lib/validators/precificacao.schema";
import { templatesApi, useImportarTemplateBiblioteca, type ProdutoTemplateListItem } from "@/hooks/use-precificacao";
import { BibliotecaDialog } from "@/components/precificacao/biblioteca-dialog";
import { BIBLIOTECA_TEMPLATES, type BibliotecaTemplate } from "@/lib/biblioteca-catalogo";
import { CurrencyInput } from "@/components/precificacao/currency-input";
import { formatCentavos } from "@/lib/utils";

const VAZIO: ProdutoTemplateInput = {
  nome: "",
  categoria: "",
  unidadeBase: "M2",
  descricao: "",
  precoVendaManualCentavos: undefined,
  precoMercadoReferenciaCentavos: undefined,
};

export function TemplatesClient({ initialData }: { initialData: ProdutoTemplateListItem[] }) {
  const { data: templates = initialData } = templatesApi.useList();
  const importarDaBiblioteca = useImportarTemplateBiblioteca();
  const toggleAtivo = templatesApi.useToggleAtivo();
  const [bibliotecaAberta, setBibliotecaAberta] = useState(false);

  const nomesExistentes = useMemo(() => new Set(templates.map((t) => t.nome.toLowerCase())), [templates]);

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
          <h1 className="text-2xl font-semibold">Templates de Produto</h1>
          <p className="text-muted-foreground">
            Combine materiais e serviços para formar o preço de cada produto (banner, adesivo, ACM...)
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setBibliotecaAberta(true)}>
            <Library className="size-4" />
            Biblioteca
          </Button>
          <TemplateFormDialog trigger={<Button><Plus className="size-4" />Novo template</Button>} />
        </div>
      </div>

      <BibliotecaDialog
        open={bibliotecaAberta}
        onOpenChange={setBibliotecaAberta}
        titulo="Biblioteca de templates"
        descricao="Produtos prontos com materiais e serviços já combinados. Materiais/serviços/máquinas que faltarem no seu cadastro são criados automaticamente."
        itens={BIBLIOTECA_TEMPLATES}
        getNome={(item) => item.nome}
        jaAdicionados={nomesExistentes}
        onAdicionar={async (item: BibliotecaTemplate) => {
          await importarDaBiblioteca.mutateAsync(item.chave);
        }}
        renderDetalhe={(item) =>
          [...item.insumos.map((i) => i.nome), ...item.servicos.map((s) => s.nome)].join(" + ")
        }
      />

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nome</TableHead>
            <TableHead>Categoria</TableHead>
            <TableHead>Unidade base</TableHead>
            <TableHead>Seu preço</TableHead>
            <TableHead>Preço de mercado</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {templates.map((template) => (
            <TableRow key={template.id}>
              <TableCell className="font-medium">{template.nome}</TableCell>
              <TableCell>{template.categoria ?? "—"}</TableCell>
              <TableCell>{template.unidadeBase}</TableCell>
              <TableCell>
                {template.precoVendaManualCentavos != null
                  ? formatCentavos(template.precoVendaManualCentavos)
                  : "—"}
              </TableCell>
              <TableCell>
                {template.precoMercadoReferenciaCentavos != null
                  ? formatCentavos(template.precoMercadoReferenciaCentavos)
                  : "—"}
              </TableCell>
              <TableCell>
                <Badge variant={template.ativo ? "default" : "outline"}>
                  {template.ativo ? "Ativo" : "Inativo"}
                </Badge>
              </TableCell>
              <TableCell className="flex justify-end gap-2">
                <TemplateFormDialog
                  template={template}
                  trigger={
                    <Button variant="outline" size="sm">
                      <Pencil className="size-3.5" />
                    </Button>
                  }
                />
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/precificacao/templates/${template.id}`}>
                    <Settings2 className="size-3.5" />
                    Composição
                  </Link>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={toggleAtivo.isPending}
                  onClick={() => alternarAtivo(template.id, template.ativo)}
                >
                  {template.ativo ? "Desativar" : "Reativar"}
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function TemplateFormDialog({
  trigger,
  template,
}: {
  trigger: React.ReactNode;
  template?: ProdutoTemplateListItem;
}) {
  const [open, setOpen] = useState(false);
  const criar = templatesApi.useCreate();
  const atualizar = templatesApi.useUpdate(template?.id ?? "");
  const salvando = criar.isPending || atualizar.isPending;

  const valoresTemplate = (t: ProdutoTemplateListItem): ProdutoTemplateInput => ({
    nome: t.nome,
    categoria: t.categoria ?? "",
    unidadeBase: t.unidadeBase as ProdutoTemplateInput["unidadeBase"],
    descricao: t.descricao ?? "",
    precoVendaManualCentavos: t.precoVendaManualCentavos ?? undefined,
    precoMercadoReferenciaCentavos: t.precoMercadoReferenciaCentavos ?? undefined,
  });

  const form = useForm<ProdutoTemplateInput>({
    resolver: zodResolver(produtoTemplateSchema),
    defaultValues: template ? valoresTemplate(template) : VAZIO,
  });

  useEffect(() => {
    if (open) form.reset(template ? valoresTemplate(template) : VAZIO);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  async function onSubmit(values: ProdutoTemplateInput) {
    try {
      if (template) {
        await atualizar.mutateAsync(values);
        toast.success("Template atualizado");
      } else {
        await criar.mutateAsync(values);
        toast.success("Template criado — adicione a composição de materiais e serviços");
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
          <DialogTitle>{template ? "Editar template" : "Novo template de produto"}</DialogTitle>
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
                    <Input placeholder="Banner Lona 440g, Adesivo Recortado..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="categoria"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Categoria</FormLabel>
                    <FormControl>
                      <Input placeholder="Banners, Adesivos..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="unidadeBase"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Unidade base</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="M2">m²</SelectItem>
                        <SelectItem value="UNIDADE">Unidade</SelectItem>
                        <SelectItem value="ML">Metro linear</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="descricao"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descrição</FormLabel>
                  <FormControl>
                    <Textarea rows={2} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="precoVendaManualCentavos"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Seu preço de referência (opcional)</FormLabel>
                  <FormControl>
                    <CurrencyInput value={field.value} onChange={field.onChange} />
                  </FormControl>
                  <p className="text-muted-foreground text-xs">
                    Só para referência — o orçamento continua calculando o preço a partir da margem/imposto/comissão
                    configurados. Ajuste com margem automática na tela de composição.
                  </p>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="precoMercadoReferenciaCentavos"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Preço de mercado em Salvador (opcional)</FormLabel>
                  <FormControl>
                    <CurrencyInput value={field.value} onChange={field.onChange} />
                  </FormControl>
                  <p className="text-muted-foreground text-xs">
                    Quanto a concorrência cobra por essa unidade base na região — só para comparar na tela de
                    composição, não afeta o orçamento.
                  </p>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="submit" disabled={salvando}>
                {salvando ? "Salvando..." : template ? "Salvar" : "Criar"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
