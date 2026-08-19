"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Plus, Pencil, Library } from "lucide-react";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { servicoSchema, type ServicoInput } from "@/lib/validators/precificacao.schema";
import { servicosApi, type Servico } from "@/hooks/use-precificacao";
import { CurrencyInput } from "@/components/precificacao/currency-input";
import { BibliotecaDialog } from "@/components/precificacao/biblioteca-dialog";
import { BIBLIOTECA_SERVICOS, type BibliotecaServico } from "@/lib/biblioteca-catalogo";
import { formatCentavos } from "@/lib/utils";

const UNIDADES_REFERENCIA = [
  { value: "POR_M2", label: "Por m²" },
  { value: "POR_UNIDADE", label: "Por unidade" },
  { value: "POR_METRO_LINEAR", label: "Por metro linear" },
  { value: "FIXO", label: "Fixo (independe da quantidade)" },
];

const VAZIO: ServicoInput = {
  nome: "",
  maquinaId: "",
  tempoPadraoMinutos: 0,
  unidadeReferencia: "POR_M2",
  custoMaoDeObraHoraCentavos: 0,
};

export function ServicosClient({
  initialData,
  maquinas,
}: {
  initialData: Servico[];
  maquinas: { id: string; nome: string }[];
}) {
  const { data: servicos = initialData } = servicosApi.useList();
  const toggleAtivo = servicosApi.useToggleAtivo();
  const criarDaBiblioteca = servicosApi.useCreate();
  const [bibliotecaAberta, setBibliotecaAberta] = useState(false);

  const nomesExistentes = useMemo(() => new Set(servicos.map((s) => s.nome.toLowerCase())), [servicos]);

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
          <h1 className="text-2xl font-semibold">Serviços de Produção</h1>
          <p className="text-muted-foreground">Etapas de produção (impressão, laminação, instalação...)</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setBibliotecaAberta(true)}>
            <Library className="size-4" />
            Biblioteca
          </Button>
          <ServicoFormDialog maquinas={maquinas} trigger={<Button><Plus className="size-4" />Novo serviço</Button>} />
        </div>
      </div>

      <BibliotecaDialog
        open={bibliotecaAberta}
        onOpenChange={setBibliotecaAberta}
        titulo="Biblioteca de serviços"
        descricao="Etapas de produção comuns do setor. Quando a máquina sugerida já existir no seu cadastro, o serviço é vinculado automaticamente."
        itens={BIBLIOTECA_SERVICOS}
        getNome={(item) => item.nome}
        jaAdicionados={nomesExistentes}
        onAdicionar={async (item: BibliotecaServico) => {
          const maquinaVinculada = item.maquinaSugerida
            ? maquinas.find((m) => m.nome.toLowerCase() === item.maquinaSugerida?.toLowerCase())
            : undefined;
          await criarDaBiblioteca.mutateAsync({
            nome: item.nome,
            maquinaId: maquinaVinculada?.id ?? "",
            tempoPadraoMinutos: item.tempoPadraoMinutos,
            unidadeReferencia: item.unidadeReferencia,
            custoMaoDeObraHoraCentavos: item.custoMaoDeObraHoraCentavos,
          });
        }}
        renderDetalhe={(item) => {
          const partes = [
            UNIDADES_REFERENCIA.find((u) => u.value === item.unidadeReferencia)?.label,
            formatCentavos(item.custoMaoDeObraHoraCentavos) + "/h",
          ];
          if (item.maquinaSugerida) partes.push(`máquina: ${item.maquinaSugerida}`);
          return partes.join(" · ");
        }}
      />

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nome</TableHead>
            <TableHead>Referência</TableHead>
            <TableHead>Máquina</TableHead>
            <TableHead>Mão de obra/hora</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {servicos.map((servico) => (
            <TableRow key={servico.id}>
              <TableCell className="font-medium">{servico.nome}</TableCell>
              <TableCell>
                {UNIDADES_REFERENCIA.find((u) => u.value === servico.unidadeReferencia)?.label}
              </TableCell>
              <TableCell>{servico.maquina?.nome ?? "—"}</TableCell>
              <TableCell>{formatCentavos(servico.custoMaoDeObraHoraCentavos)}/h</TableCell>
              <TableCell>
                <Badge variant={servico.ativo ? "default" : "outline"}>
                  {servico.ativo ? "Ativo" : "Inativo"}
                </Badge>
              </TableCell>
              <TableCell className="flex justify-end gap-2">
                <ServicoFormDialog
                  servico={servico}
                  maquinas={maquinas}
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
                  onClick={() => alternarAtivo(servico.id, servico.ativo)}
                >
                  {servico.ativo ? "Desativar" : "Reativar"}
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function ServicoFormDialog({
  trigger,
  servico,
  maquinas,
}: {
  trigger: React.ReactNode;
  servico?: Servico;
  maquinas: { id: string; nome: string }[];
}) {
  const [open, setOpen] = useState(false);
  const criar = servicosApi.useCreate();
  const atualizar = servicosApi.useUpdate(servico?.id ?? "");
  const salvando = criar.isPending || atualizar.isPending;

  const form = useForm<ServicoInput>({
    resolver: zodResolver(servicoSchema),
    defaultValues: servico
      ? {
          nome: servico.nome,
          maquinaId: servico.maquinaId ?? "",
          tempoPadraoMinutos: servico.tempoPadraoMinutos,
          unidadeReferencia: servico.unidadeReferencia as ServicoInput["unidadeReferencia"],
          custoMaoDeObraHoraCentavos: servico.custoMaoDeObraHoraCentavos,
        }
      : VAZIO,
  });

  useEffect(() => {
    if (open) {
      form.reset(
        servico
          ? {
              nome: servico.nome,
              maquinaId: servico.maquinaId ?? "",
              tempoPadraoMinutos: servico.tempoPadraoMinutos,
              unidadeReferencia: servico.unidadeReferencia as ServicoInput["unidadeReferencia"],
              custoMaoDeObraHoraCentavos: servico.custoMaoDeObraHoraCentavos,
            }
          : VAZIO,
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  async function onSubmit(values: ServicoInput) {
    try {
      if (servico) {
        await atualizar.mutateAsync(values);
        toast.success("Serviço atualizado");
      } else {
        await criar.mutateAsync(values);
        toast.success("Serviço cadastrado");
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
          <DialogTitle>{servico ? "Editar serviço" : "Novo serviço"}</DialogTitle>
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
                    <Input placeholder="Impressão solvente, Laminação, Instalação..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="unidadeReferencia"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Referência de tempo</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {UNIDADES_REFERENCIA.map((u) => (
                        <SelectItem key={u.value} value={u.value}>
                          {u.label}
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
              name="maquinaId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Máquina (opcional)</FormLabel>
                  <Select
                    onValueChange={(v) => field.onChange(v === "NENHUMA" ? "" : v)}
                    value={field.value || "NENHUMA"}
                  >
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="NENHUMA">Nenhuma (só mão de obra)</SelectItem>
                      {maquinas.map((m) => (
                        <SelectItem key={m.id} value={m.id}>
                          {m.nome}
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
                name="tempoPadraoMinutos"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tempo padrão (minutos)</FormLabel>
                    <FormControl>
                      <Input type="number" min="0" step="0.1" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="custoMaoDeObraHoraCentavos"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Mão de obra (R$/hora)</FormLabel>
                    <FormControl>
                      <CurrencyInput value={field.value} onChange={field.onChange} />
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
