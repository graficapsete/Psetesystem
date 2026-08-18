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
  type ComposicaoInsumoInput,
  type ComposicaoServicoInput,
} from "@/lib/validators/precificacao.schema";
import {
  useProdutoTemplate,
  useAddComposicaoInsumo,
  useRemoveComposicaoInsumo,
  useAddComposicaoServico,
  useRemoveComposicaoServico,
  type ProdutoTemplateDetalhe,
  type Insumo,
  type Servico,
  type ConfiguracaoPrecificacao,
} from "@/hooks/use-precificacao";
import { calcularItem } from "@/lib/pricing/engine";
import { formatCentavos } from "@/lib/utils";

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
      <SimuladorCard template={template} config={config} />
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

function SimuladorCard({
  template,
  config,
}: {
  template: ProdutoTemplateDetalhe;
  config: ConfiguracaoPrecificacao;
}) {
  const [quantidade, setQuantidade] = useState(1);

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
    });
  }, [template, quantidade, config]);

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
            </div>
          </div>
        ) : (
          <p className="text-muted-foreground text-sm">
            Adicione materiais e/ou serviços à composição para simular o preço.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
