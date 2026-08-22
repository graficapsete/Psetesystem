"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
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
import { insumoSchema, type InsumoInput } from "@/lib/validators/precificacao.schema";
import { insumosApi, useInsumoHistoricoCusto, type Insumo } from "@/hooks/use-precificacao";
import { CurrencyInput, PercentInput } from "@/components/precificacao/currency-input";
import { BibliotecaDialog } from "@/components/precificacao/biblioteca-dialog";
import { BIBLIOTECA_MATERIAIS, type BibliotecaInsumo } from "@/lib/biblioteca-catalogo";
import { formatCentavos, formatPercentual } from "@/lib/utils";
import { useSugerirInsumo } from "@/hooks/use-ia";
import type { SugestaoInsumo } from "@/lib/validators/ia.schema";
import { SugestaoTextoDialog } from "@/components/ia/sugestao-texto-dialog";

const ORIGEM_LABEL: Record<string, string> = { MANUAL: "Manual", COMPRA: "Compra" };

const UNIDADES = ["M2", "ML", "UNIDADE", "KG", "L"];

const VAZIO: InsumoInput = {
  nome: "",
  unidadeMedida: "M2",
  custoUnitarioCentavos: 0,
  percentualPerda: 0,
  estoqueAtual: undefined,
  estoqueMinimo: undefined,
  larguraBobinaMetros: undefined,
};

export function MateriaisClient({ initialData }: { initialData: Insumo[] }) {
  const { data: insumos = initialData } = insumosApi.useList();
  const toggleAtivo = insumosApi.useToggleAtivo();
  const criarDaBiblioteca = insumosApi.useCreate();
  const [bibliotecaAberta, setBibliotecaAberta] = useState(false);
  const filtroEstoqueBaixo = useSearchParams().get("estoqueBaixo") === "1";

  const nomesExistentes = useMemo(() => new Set(insumos.map((i) => i.nome.toLowerCase())), [insumos]);
  const insumosFiltrados = filtroEstoqueBaixo
    ? insumos.filter((i) => i.estoqueAtual != null && i.estoqueMinimo != null && i.estoqueAtual < i.estoqueMinimo)
    : insumos;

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
          <h1 className="text-2xl font-semibold">Materiais</h1>
          <p className="text-muted-foreground">Insumos usados na composição dos produtos</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setBibliotecaAberta(true)}>
            <Library className="size-4" />
            Biblioteca
          </Button>
          <InsumoFormDialog trigger={<Button><Plus className="size-4" />Novo material</Button>} />
        </div>
      </div>

      <BibliotecaDialog
        open={bibliotecaAberta}
        onOpenChange={setBibliotecaAberta}
        titulo="Biblioteca de materiais"
        descricao="Materiais comuns do setor de comunicação visual — adicione com um clique e ajuste os valores depois."
        itens={BIBLIOTECA_MATERIAIS}
        getNome={(item) => item.nome}
        jaAdicionados={nomesExistentes}
        onAdicionar={async (item: BibliotecaInsumo) => {
          await criarDaBiblioteca.mutateAsync({
            nome: item.nome,
            unidadeMedida: item.unidadeMedida,
            custoUnitarioCentavos: item.custoUnitarioCentavos,
            percentualPerda: item.percentualPerda,
            larguraBobinaMetros: item.larguraBobinaMetros,
          });
        }}
        renderDetalhe={(item) => `${item.unidadeMedida} · ${formatCentavos(item.custoUnitarioCentavos)}`}
      />

      {filtroEstoqueBaixo && (
        <div className="flex items-center justify-between rounded-md border border-amber-500/40 bg-amber-500/5 px-3 py-2 text-sm">
          <span>
            Mostrando só materiais com <strong>estoque abaixo do mínimo</strong> ({insumosFiltrados.length})
          </span>
          <Link href="/precificacao/materiais" className="underline">
            Limpar filtro
          </Link>
        </div>
      )}

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nome</TableHead>
            <TableHead>Unidade</TableHead>
            <TableHead>Custo unitário</TableHead>
            <TableHead>Perda</TableHead>
            <TableHead>Estoque</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {insumosFiltrados.map((insumo) => (
            <TableRow key={insumo.id}>
              <TableCell className="font-medium">{insumo.nome}</TableCell>
              <TableCell>{insumo.unidadeMedida}</TableCell>
              <TableCell>
                {formatCentavos(insumo.custoUnitarioCentavos)}
                {insumo.historicoCustos && insumo.historicoCustos.length > 0 && (
                  <div className="text-muted-foreground text-xs">
                    atualizado{" "}
                    {formatDistanceToNow(new Date(insumo.historicoCustos[0].criadoEm), {
                      locale: ptBR,
                      addSuffix: true,
                    })}
                  </div>
                )}
              </TableCell>
              <TableCell>{formatPercentual(insumo.percentualPerda)}</TableCell>
              <TableCell>
                {insumo.estoqueAtual != null ? (
                  <span
                    className={
                      insumo.estoqueMinimo != null && insumo.estoqueAtual < insumo.estoqueMinimo
                        ? "text-destructive font-medium"
                        : ""
                    }
                  >
                    {insumo.estoqueAtual} {insumo.unidadeMedida}
                    {insumo.estoqueMinimo != null && insumo.estoqueAtual < insumo.estoqueMinimo && (
                      <Badge variant="destructive" className="ml-2 text-[10px]">
                        baixo
                      </Badge>
                    )}
                  </span>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </TableCell>
              <TableCell>
                <Badge variant={insumo.ativo ? "default" : "outline"}>{insumo.ativo ? "Ativo" : "Inativo"}</Badge>
              </TableCell>
              <TableCell className="flex justify-end gap-2">
                <InsumoFormDialog
                  insumo={insumo}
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
                  onClick={() => alternarAtivo(insumo.id, insumo.ativo)}
                >
                  {insumo.ativo ? "Desativar" : "Reativar"}
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function InsumoFormDialog({ trigger, insumo }: { trigger: React.ReactNode; insumo?: Insumo }) {
  const [open, setOpen] = useState(false);
  const criar = insumosApi.useCreate();
  const atualizar = insumosApi.useUpdate(insumo?.id ?? "");
  const salvando = criar.isPending || atualizar.isPending;
  const sugerirInsumo = useSugerirInsumo();
  const { data: historico = [] } = useInsumoHistoricoCusto(insumo?.id ?? "", open && !!insumo);

  const form = useForm<InsumoInput>({
    resolver: zodResolver(insumoSchema),
    defaultValues: insumo
      ? {
          nome: insumo.nome,
          unidadeMedida: insumo.unidadeMedida as InsumoInput["unidadeMedida"],
          custoUnitarioCentavos: insumo.custoUnitarioCentavos,
          percentualPerda: insumo.percentualPerda,
          estoqueAtual: insumo.estoqueAtual ?? undefined,
          estoqueMinimo: insumo.estoqueMinimo ?? undefined,
          larguraBobinaMetros: insumo.larguraBobinaMetros ?? undefined,
        }
      : VAZIO,
  });
  const unidadeSelecionada = useWatch({ control: form.control, name: "unidadeMedida" });

  useEffect(() => {
    if (open) {
      form.reset(
        insumo
          ? {
              nome: insumo.nome,
              unidadeMedida: insumo.unidadeMedida as InsumoInput["unidadeMedida"],
              custoUnitarioCentavos: insumo.custoUnitarioCentavos,
              percentualPerda: insumo.percentualPerda,
              estoqueAtual: insumo.estoqueAtual ?? undefined,
              estoqueMinimo: insumo.estoqueMinimo ?? undefined,
            }
          : VAZIO,
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  async function onSubmit(values: InsumoInput) {
    try {
      if (insumo) {
        await atualizar.mutateAsync(values);
        toast.success("Material atualizado");
      } else {
        await criar.mutateAsync(values);
        toast.success("Material cadastrado");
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
        <DialogHeader className="flex-row items-center justify-between pr-8">
          <DialogTitle>{insumo ? "Editar material" : "Novo material"}</DialogTitle>
          <SugestaoTextoDialog<{ insumo: SugestaoInsumo }>
            titulo="Preencher com IA"
            descricao="Descreva o material em texto livre — a IA sugere nome, unidade e custo para você revisar."
            placeholder="Ex.: Lona 440g fosca, rolo de 50m, custa R$3,20 o metro"
            aplicarLabel="Preencher formulário"
            onGerar={(descricaoLivre) => sugerirInsumo.mutateAsync(descricaoLivre)}
            renderPreview={(resultado) => (
              <ul className="grid gap-1 text-sm">
                <li>
                  <span className="font-medium">Nome:</span> {resultado.insumo.nome}
                </li>
                <li>
                  <span className="font-medium">Unidade:</span> {resultado.insumo.unidadeMedida}
                </li>
                <li>
                  <span className="font-medium">Custo:</span> {formatCentavos(resultado.insumo.custoUnitarioCentavos)}
                </li>
                {resultado.insumo.larguraBobinaMetros != null && (
                  <li>
                    <span className="font-medium">Largura da bobina:</span> {resultado.insumo.larguraBobinaMetros}m
                  </li>
                )}
              </ul>
            )}
            onAplicar={(resultado) => {
              form.setValue("nome", resultado.insumo.nome);
              form.setValue("unidadeMedida", resultado.insumo.unidadeMedida);
              form.setValue("custoUnitarioCentavos", resultado.insumo.custoUnitarioCentavos);
              if (resultado.insumo.larguraBobinaMetros != null) {
                form.setValue("larguraBobinaMetros", resultado.insumo.larguraBobinaMetros);
              }
              toast.success("Formulário preenchido — revise antes de salvar");
            }}
          />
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
                    <Input placeholder="Lona 440g, Vinil brilho..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="unidadeMedida"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Unidade</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {UNIDADES.map((u) => (
                          <SelectItem key={u} value={u}>
                            {u}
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
                name="custoUnitarioCentavos"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Custo unitário (R$)</FormLabel>
                    <FormControl>
                      <CurrencyInput value={field.value} onChange={field.onChange} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="percentualPerda"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Perda / quebra (%)</FormLabel>
                  <FormControl>
                    <PercentInput value={field.value} onChange={field.onChange} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="estoqueAtual"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Estoque atual</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        value={field.value ?? ""}
                        onChange={(e) => field.onChange(e.target.value === "" ? undefined : e.target.value)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="estoqueMinimo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Estoque mínimo (alerta)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        value={field.value ?? ""}
                        onChange={(e) => field.onChange(e.target.value === "" ? undefined : e.target.value)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            {(unidadeSelecionada === "M2" || unidadeSelecionada === "ML") && (
              <FormField
                control={form.control}
                name="larguraBobinaMetros"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Largura da bobina (m)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="Ex.: 1.60"
                        value={field.value ?? ""}
                        onChange={(e) => field.onChange(e.target.value === "" ? undefined : e.target.value)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            {insumo && historico.length > 0 && (
              <div className="grid gap-2">
                <span className="text-sm font-medium">Histórico de custo</span>
                <div className="grid gap-1.5">
                  {historico.map((h) => (
                    <div key={h.id} className="flex items-center justify-between rounded-md border p-2 text-sm">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{ORIGEM_LABEL[h.origem] ?? h.origem}</Badge>
                        <span>
                          {formatCentavos(h.custoUnitarioAnteriorCentavos)} → {formatCentavos(h.custoUnitarioNovoCentavos)}
                        </span>
                      </div>
                      <span className="text-muted-foreground text-xs">
                        {formatDistanceToNow(new Date(h.criadoEm), { locale: ptBR, addSuffix: true })}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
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
