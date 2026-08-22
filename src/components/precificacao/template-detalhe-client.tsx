"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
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
  composicaoInsumoSchema,
  composicaoServicoSchema,
  faixaPrecoTemplateSchema,
  type ComposicaoInsumoInput,
  type ComposicaoServicoInput,
  type FaixaPrecoTemplateInput,
} from "@/lib/validators/precificacao.schema";
import {
  useProdutoTemplate,
  useAddComposicaoInsumo,
  useRemoveComposicaoInsumo,
  useAddComposicaoServico,
  useRemoveComposicaoServico,
  useAddFaixaPreco,
  useRemoveFaixaPreco,
  templatesApi,
  type ProdutoTemplateDetalhe,
  type Insumo,
  type Servico,
  type ConfiguracaoPrecificacao,
} from "@/hooks/use-precificacao";
import type { ProdutoTemplateInput } from "@/lib/validators/precificacao.schema";
import { calcularItem, calcularMargemSugerida, encontrarFaixaPreco } from "@/lib/pricing/engine";
import { CurrencyInput } from "@/components/precificacao/currency-input";
import { formatCentavos, formatPercentual, cn } from "@/lib/utils";

const UNIDADE_BASE_LABEL: Record<string, string> = { M2: "m²", UNIDADE: "unidade(s)", ML: "metro(s) linear(es)" };

export function TemplateDetalheClient({
  template: inicial,
  insumosDisponiveis,
  servicosDisponiveis,
  config,
}: {
  template: ProdutoTemplateDetalhe;
  insumosDisponiveis: Insumo[];
  servicosDisponiveis: Servico[];
  config: ConfiguracaoPrecificacao;
}) {
  const { data: template = inicial } = useProdutoTemplate(inicial.id);

  return (
    <div className="grid gap-4">
      <div>
        <Button variant="ghost" size="sm" asChild className="mb-2 -ml-2">
          <Link href="/precificacao/templates">
            <ArrowLeft className="size-3.5" />
            Voltar
          </Link>
        </Button>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-semibold">{template.nome}</h1>
          <Badge variant={template.ativo ? "default" : "outline"}>{template.ativo ? "Ativo" : "Inativo"}</Badge>
        </div>
        <p className="text-muted-foreground">
          {template.categoria ? `${template.categoria} · ` : ""}
          Unidade base: {UNIDADE_BASE_LABEL[template.unidadeBase] ?? template.unidadeBase}
        </p>
      </div>

      <ComposicaoInsumosCard template={template} insumosDisponiveis={insumosDisponiveis} />
      <ComposicaoServicosCard template={template} servicosDisponiveis={servicosDisponiveis} />
      <FaixasPrecoCard template={template} />
      <SimuladorCard template={template} config={config} />
      <ComparacaoMercadoCard template={template} config={config} />
    </div>
  );
}

function ComposicaoInsumosCard({
  template,
  insumosDisponiveis,
}: {
  template: ProdutoTemplateDetalhe;
  insumosDisponiveis: Insumo[];
}) {
  const remover = useRemoveComposicaoInsumo(template.id);

  async function excluir(id: string) {
    try {
      await remover.mutateAsync(id);
      toast.success("Material removido da composição");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <div>
          <CardTitle>Materiais</CardTitle>
          <CardDescription>Quantidade consumida por unidade base do produto</CardDescription>
        </div>
        <AddComposicaoInsumoDialog templateId={template.id} insumosDisponiveis={insumosDisponiveis} />
      </CardHeader>
      <CardContent>
        {template.composicaoInsumos.length === 0 ? (
          <p className="text-muted-foreground text-sm">Nenhum material na composição.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Material</TableHead>
                <TableHead>Qtd. por unidade base</TableHead>
                <TableHead>Custo unitário</TableHead>
                <TableHead className="text-right"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {template.composicaoInsumos.map((ci) => (
                <TableRow key={ci.id}>
                  <TableCell className="font-medium">{ci.insumo.nome}</TableCell>
                  <TableCell>
                    {ci.quantidadePorUnidadeBase} {ci.insumo.unidadeMedida}
                  </TableCell>
                  <TableCell>{formatCentavos(ci.insumo.custoUnitarioCentavos)}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => excluir(ci.id)}>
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

function AddComposicaoInsumoDialog({
  templateId,
  insumosDisponiveis,
}: {
  templateId: string;
  insumosDisponiveis: Insumo[];
}) {
  const [open, setOpen] = useState(false);
  const adicionar = useAddComposicaoInsumo(templateId);
  const form = useForm<ComposicaoInsumoInput>({
    resolver: zodResolver(composicaoInsumoSchema),
    defaultValues: { insumoId: "", quantidadePorUnidadeBase: 0 },
  });

  async function onSubmit(values: ComposicaoInsumoInput) {
    try {
      await adicionar.mutateAsync(values);
      toast.success("Material adicionado");
      form.reset({ insumoId: "", quantidadePorUnidadeBase: 0 });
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
          Adicionar material
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Adicionar material à composição</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
            <FormField
              control={form.control}
              name="insumoId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Material</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Selecione um material" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {insumosDisponiveis.map((i) => (
                        <SelectItem key={i.id} value={i.id}>
                          {i.nome} ({i.unidadeMedida})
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
              name="quantidadePorUnidadeBase"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Quantidade por unidade base do produto</FormLabel>
                  <FormControl>
                    <Input type="number" step="0.001" min="0" {...field} />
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

function ComposicaoServicosCard({
  template,
  servicosDisponiveis,
}: {
  template: ProdutoTemplateDetalhe;
  servicosDisponiveis: Servico[];
}) {
  const remover = useRemoveComposicaoServico(template.id);

  async function excluir(id: string) {
    try {
      await remover.mutateAsync(id);
      toast.success("Serviço removido da composição");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <div>
          <CardTitle>Serviços</CardTitle>
          <CardDescription>Minutos por unidade base (ou minutos fixos, se o serviço for &quot;Fixo&quot;)</CardDescription>
        </div>
        <AddComposicaoServicoDialog templateId={template.id} servicosDisponiveis={servicosDisponiveis} />
      </CardHeader>
      <CardContent>
        {template.composicaoServicos.length === 0 ? (
          <p className="text-muted-foreground text-sm">Nenhum serviço na composição.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Serviço</TableHead>
                <TableHead>Minutos</TableHead>
                <TableHead>Mão de obra/hora</TableHead>
                <TableHead>Máquina</TableHead>
                <TableHead className="text-right"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {template.composicaoServicos.map((cs) => (
                <TableRow key={cs.id}>
                  <TableCell className="font-medium">{cs.servico.nome}</TableCell>
                  <TableCell>{cs.quantidadePorUnidadeBase}min</TableCell>
                  <TableCell>{formatCentavos(cs.servico.custoMaoDeObraHoraCentavos)}/h</TableCell>
                  <TableCell>{cs.servico.maquina?.nome ?? "—"}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => excluir(cs.id)}>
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

function AddComposicaoServicoDialog({
  templateId,
  servicosDisponiveis,
}: {
  templateId: string;
  servicosDisponiveis: Servico[];
}) {
  const [open, setOpen] = useState(false);
  const adicionar = useAddComposicaoServico(templateId);
  const form = useForm<ComposicaoServicoInput>({
    resolver: zodResolver(composicaoServicoSchema),
    defaultValues: { servicoId: "", quantidadePorUnidadeBase: 0 },
  });

  async function onSubmit(values: ComposicaoServicoInput) {
    try {
      await adicionar.mutateAsync(values);
      toast.success("Serviço adicionado");
      form.reset({ servicoId: "", quantidadePorUnidadeBase: 0 });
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
          Adicionar serviço
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Adicionar serviço à composição</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
            <FormField
              control={form.control}
              name="servicoId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Serviço</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Selecione um serviço" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {servicosDisponiveis.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.nome}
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
              name="quantidadePorUnidadeBase"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Minutos por unidade base (ou minutos fixos totais)</FormLabel>
                  <FormControl>
                    <Input type="number" step="0.1" min="0" {...field} />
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

function FaixasPrecoCard({ template }: { template: ProdutoTemplateDetalhe }) {
  const remover = useRemoveFaixaPreco(template.id);

  async function excluir(id: string) {
    try {
      await remover.mutateAsync(id);
      toast.success("Faixa de preço removida");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <div>
          <CardTitle>Faixas de preço por quantidade</CardTitle>
          <CardDescription>
            Desconto progressivo por volume — acima de cada faixa, o preço por{" "}
            {UNIDADE_BASE_LABEL[template.unidadeBase] ?? template.unidadeBase} muda para o valor definido, em vez do
            calculado pela margem padrão. Isso afeta o preço real do orçamento quando este produto for usado.
          </CardDescription>
        </div>
        <AddFaixaPrecoDialog templateId={template.id} />
      </CardHeader>
      <CardContent>
        {template.faixasPreco.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            Nenhuma faixa cadastrada — o preço continua vindo da margem/imposto/comissão padrão para qualquer
            quantidade.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>De</TableHead>
                <TableHead>Até</TableHead>
                <TableHead>Preço por {UNIDADE_BASE_LABEL[template.unidadeBase] ?? template.unidadeBase}</TableHead>
                <TableHead className="text-right"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {template.faixasPreco.map((f) => (
                <TableRow key={f.id}>
                  <TableCell>{f.quantidadeMinima}</TableCell>
                  <TableCell>{f.quantidadeMaxima != null ? f.quantidadeMaxima : "sem limite"}</TableCell>
                  <TableCell className="font-medium">{formatCentavos(f.precoVendaCentavos)}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => excluir(f.id)}>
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

function AddFaixaPrecoDialog({ templateId }: { templateId: string }) {
  const [open, setOpen] = useState(false);
  const adicionar = useAddFaixaPreco(templateId);
  const form = useForm<FaixaPrecoTemplateInput>({
    resolver: zodResolver(faixaPrecoTemplateSchema),
    defaultValues: { quantidadeMinima: 0, quantidadeMaxima: undefined, precoVendaCentavos: 0 },
  });

  async function onSubmit(values: FaixaPrecoTemplateInput) {
    try {
      await adicionar.mutateAsync(values);
      toast.success("Faixa de preço adicionada");
      form.reset({ quantidadeMinima: 0, quantidadeMaxima: undefined, precoVendaCentavos: 0 });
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
          Adicionar faixa
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Adicionar faixa de preço</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="quantidadeMinima"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Quantidade mínima</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" min="0" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="quantidadeMaxima"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Quantidade máxima (opcional)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="Sem limite superior"
                        value={field.value ?? ""}
                        onChange={(e) => field.onChange(e.target.value === "" ? undefined : e.target.value)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="precoVendaCentavos"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Preço de venda por unidade base nesta faixa</FormLabel>
                  <FormControl>
                    <CurrencyInput value={field.value} onChange={field.onChange} />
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

function SimuladorCard({
  template,
  config,
}: {
  template: ProdutoTemplateDetalhe;
  config: ConfiguracaoPrecificacao;
}) {
  const [quantidade, setQuantidade] = useState(1);
  const [precoManualCentavos, setPrecoManualCentavos] = useState<number | undefined>(
    template.precoVendaManualCentavos ?? undefined,
  );
  const atualizarTemplate = templatesApi.useUpdate(template.id);

  const faixaAplicada = useMemo(
    () => encontrarFaixaPreco(template.faixasPreco, quantidade),
    [template.faixasPreco, quantidade],
  );

  const resultado = useMemo(() => {
    if (template.composicaoInsumos.length === 0 && template.composicaoServicos.length === 0) return null;
    return calcularItem({
      composicaoInsumos: template.composicaoInsumos.map((ci) => ({
        quantidadePorUnidadeBase: ci.quantidadePorUnidadeBase,
        insumo: { custoUnitarioCentavos: ci.insumo.custoUnitarioCentavos, percentualPerda: ci.insumo.percentualPerda },
      })),
      composicaoServicos: template.composicaoServicos.map((cs) => ({
        quantidadePorUnidadeBase: cs.quantidadePorUnidadeBase,
        servico: {
          custoMaoDeObraHoraCentavos: cs.servico.custoMaoDeObraHoraCentavos,
          unidadeReferencia: cs.servico.unidadeReferencia as
            | "POR_M2"
            | "POR_UNIDADE"
            | "POR_METRO_LINEAR"
            | "FIXO",
          maquina: cs.servico.maquina
            ? { custoHoraCalculadoCentavos: cs.servico.maquina.custoHoraCalculadoCentavos ?? 0 }
            : null,
        },
      })),
      quantidadeUnidadeBase: quantidade,
      config: {
        margemLucro: config.margemLucroPadrao,
        impostoPercentual: config.impostoPercentualPadrao,
        comissaoVendedor: config.comissaoVendedorPadrao,
        overheadPercentual: config.overheadPercentual,
      },
      precoManualPorUnidadeBaseCentavos: faixaAplicada?.precoVendaCentavos,
    });
  }, [template, quantidade, config, faixaAplicada]);

  // Custo por unidade base no ponto simulado — base de comparação para o preço manual,
  // já que o preço sugerido do produto é sempre "por unidade base", independente da
  // quantidade usada para simular.
  const custoUnitarioCentavos = resultado && quantidade > 0 ? Math.round(resultado.custoTotalCentavos / quantidade) : 0;

  const margemManual = useMemo(() => {
    if (!precoManualCentavos || precoManualCentavos <= 0) return null;
    return calcularMargemSugerida(custoUnitarioCentavos, precoManualCentavos, {
      impostoPercentual: config.impostoPercentualPadrao,
      comissaoVendedor: config.comissaoVendedorPadrao,
    });
  }, [precoManualCentavos, custoUnitarioCentavos, config]);

  async function salvarPrecoSugerido() {
    try {
      await atualizarTemplate.mutateAsync({
        nome: template.nome,
        categoria: template.categoria ?? "",
        unidadeBase: template.unidadeBase as ProdutoTemplateInput["unidadeBase"],
        descricao: template.descricao ?? "",
        precoVendaManualCentavos: precoManualCentavos,
      });
      toast.success("Preço sugerido salvo no produto");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Simulador de preço</CardTitle>
        <CardDescription>Usa a margem/imposto/comissão padrão da empresa (configuráveis)</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div className="max-w-xs">
          <label className="text-sm font-medium">
            Quantidade ({UNIDADE_BASE_LABEL[template.unidadeBase] ?? template.unidadeBase})
          </label>
          <Input
            type="number"
            min="0"
            step="0.01"
            value={quantidade}
            onChange={(e) => setQuantidade(parseFloat(e.target.value) || 0)}
          />
        </div>

        {resultado ? (
          <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm sm:grid-cols-3">
            <div>
              <div className="text-muted-foreground">Materiais</div>
              <div className="font-medium">{formatCentavos(resultado.custoMateriaisCentavos)}</div>
            </div>
            <div>
              <div className="text-muted-foreground">Mão de obra</div>
              <div className="font-medium">{formatCentavos(resultado.custoMaoDeObraCentavos)}</div>
            </div>
            <div>
              <div className="text-muted-foreground">Máquina</div>
              <div className="font-medium">{formatCentavos(resultado.custoMaquinaCentavos)}</div>
            </div>
            <div>
              <div className="text-muted-foreground">Custo direto</div>
              <div className="font-medium">{formatCentavos(resultado.custoDiretoCentavos)}</div>
            </div>
            <div>
              <div className="text-muted-foreground">Custo total (c/ overhead)</div>
              <div className="font-medium">{formatCentavos(resultado.custoTotalCentavos)}</div>
            </div>
            <div>
              <div className="text-muted-foreground">Preço de venda</div>
              <div className="text-lg font-semibold">{formatCentavos(resultado.precoTotalCentavos)}</div>
              {faixaAplicada && (
                <div className="text-xs text-emerald-600 dark:text-emerald-400">
                  Faixa aplicada: {faixaAplicada.quantidadeMinima}–{faixaAplicada.quantidadeMaxima ?? "∞"} (
                  {formatCentavos(faixaAplicada.precoVendaCentavos)}/
                  {UNIDADE_BASE_LABEL[template.unidadeBase] ?? template.unidadeBase})
                </div>
              )}
            </div>
          </div>
        ) : (
          <p className="text-muted-foreground text-sm">
            Adicione materiais e/ou serviços à composição para simular o preço.
          </p>
        )}

        {resultado && (
          <div className="grid gap-3 border-t pt-4">
            <div>
              <h3 className="text-sm font-medium">Preço de venda manual</h3>
              <p className="text-muted-foreground text-xs">
                Informe o preço que pretende cobrar por {UNIDADE_BASE_LABEL[template.unidadeBase] ?? template.unidadeBase} — a margem é calculada automaticamente a partir do custo simulado acima (use quantidade 1 para comparar por unidade base).
              </p>
            </div>
            <div className="max-w-xs">
              <CurrencyInput
                value={precoManualCentavos}
                onChange={setPrecoManualCentavos}
                placeholder="0,00"
              />
            </div>

            {margemManual && (
              <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm sm:grid-cols-4">
                <div>
                  <div className="text-muted-foreground">Custo (por unidade)</div>
                  <div className="font-medium">{formatCentavos(custoUnitarioCentavos)}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Lucro bruto</div>
                  <div className={cn("font-medium", margemManual.lucroBrutoCentavos < 0 && "text-destructive")}>
                    {formatCentavos(margemManual.lucroBrutoCentavos)}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground">Margem bruta</div>
                  <div
                    className={cn(
                      "font-medium",
                      margemManual.margemBrutaPercentual < 0 && "text-destructive",
                    )}
                  >
                    {formatPercentual(margemManual.margemBrutaPercentual)}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground">
                    Imposto + comissão (est.)
                  </div>
                  <div className="font-medium">
                    {formatCentavos(margemManual.impostoCentavos + margemManual.comissaoCentavos)}
                  </div>
                </div>
                <div className="col-span-2 sm:col-span-2">
                  <div className="text-muted-foreground">Lucro líquido estimado</div>
                  <div
                    className={cn(
                      "text-lg font-semibold",
                      margemManual.lucroLiquidoCentavos < 0 && "text-destructive",
                    )}
                  >
                    {formatCentavos(margemManual.lucroLiquidoCentavos)}
                  </div>
                </div>
                <div className="col-span-2 sm:col-span-2">
                  <div className="text-muted-foreground">Margem líquida estimada</div>
                  <div
                    className={cn(
                      "text-lg font-semibold",
                      margemManual.margemLiquidaPercentual < 0
                        ? "text-destructive"
                        : "text-emerald-600 dark:text-emerald-400",
                    )}
                  >
                    {formatPercentual(margemManual.margemLiquidaPercentual)}
                  </div>
                </div>
              </div>
            )}

            <div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={atualizarTemplate.isPending}
                onClick={salvarPrecoSugerido}
              >
                {atualizarTemplate.isPending ? "Salvando..." : "Salvar como preço sugerido do produto"}
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ComparacaoMercadoCard({
  template,
  config,
}: {
  template: ProdutoTemplateDetalhe;
  config: ConfiguracaoPrecificacao;
}) {
  const [precoMercadoCentavos, setPrecoMercadoCentavos] = useState<number | undefined>(
    template.precoMercadoReferenciaCentavos ?? undefined,
  );
  const atualizarTemplate = templatesApi.useUpdate(template.id);

  const resultado = useMemo(() => {
    if (template.composicaoInsumos.length === 0 && template.composicaoServicos.length === 0) return null;
    return calcularItem({
      composicaoInsumos: template.composicaoInsumos.map((ci) => ({
        quantidadePorUnidadeBase: ci.quantidadePorUnidadeBase,
        insumo: { custoUnitarioCentavos: ci.insumo.custoUnitarioCentavos, percentualPerda: ci.insumo.percentualPerda },
      })),
      composicaoServicos: template.composicaoServicos.map((cs) => ({
        quantidadePorUnidadeBase: cs.quantidadePorUnidadeBase,
        servico: {
          custoMaoDeObraHoraCentavos: cs.servico.custoMaoDeObraHoraCentavos,
          unidadeReferencia: cs.servico.unidadeReferencia as
            | "POR_M2"
            | "POR_UNIDADE"
            | "POR_METRO_LINEAR"
            | "FIXO",
          maquina: cs.servico.maquina
            ? { custoHoraCalculadoCentavos: cs.servico.maquina.custoHoraCalculadoCentavos ?? 0 }
            : null,
        },
      })),
      quantidadeUnidadeBase: 1,
      config: {
        margemLucro: config.margemLucroPadrao,
        impostoPercentual: config.impostoPercentualPadrao,
        comissaoVendedor: config.comissaoVendedorPadrao,
        overheadPercentual: config.overheadPercentual,
      },
    });
  }, [template, config]);

  const custoUnitarioCentavos = resultado?.custoTotalCentavos ?? 0;

  const margemSugerida = useMemo(() => {
    if (!precoMercadoCentavos || precoMercadoCentavos <= 0) return null;
    return calcularMargemSugerida(custoUnitarioCentavos, precoMercadoCentavos, {
      impostoPercentual: config.impostoPercentualPadrao,
      comissaoVendedor: config.comissaoVendedorPadrao,
    });
  }, [precoMercadoCentavos, custoUnitarioCentavos, config]);

  // Positivo = o mercado permite uma margem maior que a configurada (dinheiro deixado na mesa).
  // Negativo = a margem configurada já está acima do que o preço de mercado sugere.
  const folgaPontosPercentuais = margemSugerida
    ? margemSugerida.margemLiquidaPercentual - config.margemLucroPadrao
    : null;

  const atualizadoHaMeses = template.precoMercadoAtualizadoEm
    ? Math.floor(
        (Date.now() - new Date(template.precoMercadoAtualizadoEm).getTime()) / (1000 * 60 * 60 * 24 * 30),
      )
    : null;

  async function salvarPrecoMercado() {
    try {
      await atualizarTemplate.mutateAsync({
        nome: template.nome,
        categoria: template.categoria ?? "",
        unidadeBase: template.unidadeBase as ProdutoTemplateInput["unidadeBase"],
        descricao: template.descricao ?? "",
        precoVendaManualCentavos: template.precoVendaManualCentavos ?? undefined,
        precoMercadoReferenciaCentavos: precoMercadoCentavos,
      });
      toast.success("Preço de mercado salvo");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  async function usarComoReferencia() {
    if (!precoMercadoCentavos) return;
    try {
      await atualizarTemplate.mutateAsync({
        nome: template.nome,
        categoria: template.categoria ?? "",
        unidadeBase: template.unidadeBase as ProdutoTemplateInput["unidadeBase"],
        descricao: template.descricao ?? "",
        precoVendaManualCentavos: precoMercadoCentavos,
        precoMercadoReferenciaCentavos: precoMercadoCentavos,
      });
      toast.success("Preço de mercado aplicado como seu preço de referência");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Comparação com o mercado (Salvador)</CardTitle>
        <CardDescription>
          Referência curada manualmente — nunca entra no cálculo do orçamento, só ajuda a avaliar se a margem
          configurada está deixando dinheiro na mesa ou fora do mercado.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="max-w-xs">
            <label className="text-sm font-medium">
              Preço de mercado por {UNIDADE_BASE_LABEL[template.unidadeBase] ?? template.unidadeBase}
            </label>
            <CurrencyInput value={precoMercadoCentavos} onChange={setPrecoMercadoCentavos} placeholder="0,00" />
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={atualizarTemplate.isPending}
            onClick={salvarPrecoMercado}
          >
            {atualizarTemplate.isPending ? "Salvando..." : "Salvar"}
          </Button>
        </div>

        {template.precoMercadoAtualizadoEm && atualizadoHaMeses != null && (
          <p className={cn("text-xs", atualizadoHaMeses >= 6 ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground")}>
            Atualizado {atualizadoHaMeses <= 0 ? "este mês" : `há ${atualizadoHaMeses} mês(es)`}
            {atualizadoHaMeses >= 6 ? " — considere revisar essa referência" : ""}
          </p>
        )}

        {!resultado && (
          <p className="text-muted-foreground text-sm">
            Adicione materiais e/ou serviços à composição para comparar com o preço de mercado.
          </p>
        )}

        {resultado && margemSugerida && (
          <>
            <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm sm:grid-cols-4">
              <div>
                <div className="text-muted-foreground">Custo (por unidade base)</div>
                <div className="font-medium">{formatCentavos(custoUnitarioCentavos)}</div>
              </div>
              <div>
                <div className="text-muted-foreground">Lucro bruto</div>
                <div className={cn("font-medium", margemSugerida.lucroBrutoCentavos < 0 && "text-destructive")}>
                  {formatCentavos(margemSugerida.lucroBrutoCentavos)}
                </div>
              </div>
              <div>
                <div className="text-muted-foreground">Margem bruta</div>
                <div className={cn("font-medium", margemSugerida.margemBrutaPercentual < 0 && "text-destructive")}>
                  {formatPercentual(margemSugerida.margemBrutaPercentual)}
                </div>
              </div>
              <div>
                <div className="text-muted-foreground">Imposto + comissão (est.)</div>
                <div className="font-medium">
                  {formatCentavos(margemSugerida.impostoCentavos + margemSugerida.comissaoCentavos)}
                </div>
              </div>
              <div className="col-span-2">
                <div className="text-muted-foreground">Margem líquida sugerida</div>
                <div
                  className={cn(
                    "text-lg font-semibold",
                    margemSugerida.margemLiquidaPercentual < 0
                      ? "text-destructive"
                      : "text-emerald-600 dark:text-emerald-400",
                  )}
                >
                  {formatPercentual(margemSugerida.margemLiquidaPercentual)}
                </div>
              </div>
              <div className="col-span-2">
                <div className="text-muted-foreground">Sua margem configurada</div>
                <div className="text-lg font-semibold">{formatPercentual(config.margemLucroPadrao)}</div>
              </div>
            </div>

            {folgaPontosPercentuais != null && (
              <Badge
                variant="outline"
                className={cn(
                  folgaPontosPercentuais > 0
                    ? "border-destructive text-destructive"
                    : "border-emerald-600 text-emerald-600 dark:border-emerald-400 dark:text-emerald-400",
                )}
              >
                {folgaPontosPercentuais > 0
                  ? `Sua margem está ${formatPercentual(Math.abs(folgaPontosPercentuais))} abaixo do mercado`
                  : folgaPontosPercentuais < 0
                    ? `Sua margem está ${formatPercentual(Math.abs(folgaPontosPercentuais))} acima do mercado`
                    : "Sua margem está igual à sugerida pelo mercado"}
              </Badge>
            )}

            <div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={atualizarTemplate.isPending}
                onClick={usarComoReferencia}
              >
                Usar preço de mercado como meu preço de referência
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
