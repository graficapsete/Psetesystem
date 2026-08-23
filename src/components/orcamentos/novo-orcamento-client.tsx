"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Plus, Trash2, ChevronDown, Car } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { orcamentoSchema, type OrcamentoInput } from "@/lib/validators/orcamento.schema";
import { useCreateOrcamento, useUpdateOrcamento } from "@/hooks/use-orcamentos";
import { useSugerirItensOrcamento } from "@/hooks/use-ia";
import type { SugestaoItemOrcamento } from "@/lib/validators/ia.schema";
import { SugestaoTextoDialog } from "@/components/ia/sugestao-texto-dialog";
import { CurrencyInput, PercentInput } from "@/components/precificacao/currency-input";
import {
  calcularItem,
  calcularItemVendaDireta,
  calcularAreaM2,
  taxaTotalPercentual,
  categorizarCustos,
  calcularContribuicaoCustoFixo,
  diluirCustoNosItens,
  encontrarFaixaPreco,
} from "@/lib/pricing/engine";
import type { UnidadeReferenciaServico } from "@/lib/pricing/types";
import { formatCentavos, formatPercentual, cn } from "@/lib/utils";
import { AlertTriangle } from "lucide-react";
import { ComposicaoCustosChart } from "@/components/orcamentos/composicao-custos-chart";
import {
  BIBLIOTECA_CUSTOS_DIVERSOS,
  BIBLIOTECA_HORA_HOMEM,
  BIBLIOTECA_DESTINOS_DESLOCAMENTO,
  DESLOCAMENTO_VALOR_KM_CENTAVOS,
} from "@/lib/biblioteca-catalogo";

interface TemplateComposto {
  id: string;
  nome: string;
  unidadeBase: string;
  composicaoInsumos: {
    quantidadePorUnidadeBase: number;
    insumo: { custoUnitarioCentavos: number; percentualPerda: number };
  }[];
  composicaoServicos: {
    quantidadePorUnidadeBase: number;
    servico: {
      custoMaoDeObraHoraCentavos: number;
      unidadeReferencia: string;
      maquina: { custoHoraCalculadoCentavos: number } | null;
    };
  }[];
  faixasPreco: { quantidadeMinima: number; quantidadeMaxima: number | null; precoVendaCentavos: number }[];
}

interface ClienteEnderecoResumo {
  id: string;
  logradouro: string;
  numero: string | null;
  bairro: string | null;
  cidade: string;
  uf: string;
}

const LOGISTICA_OPCOES = ["Instalado", "Entrega", "Retirada"];

function valorCustoAdicional(c: {
  tipo: string;
  horas?: number;
  valorHoraCentavos?: number;
  valorCentavos?: number;
}): number {
  if (c.tipo === "HORA_HOMEM") return Math.round((c.horas || 0) * (c.valorHoraCentavos || 0));
  return c.valorCentavos || 0;
}

const REGIOES_DESLOCAMENTO = ["Salvador", "Região Metropolitana"] as const;

/**
 * Custo de deslocamento calculado por km rodado (ida e volta), com destinos
 * comuns pré-preenchidos a partir de Simões Filho (sede da Psete) para
 * agilizar — km e valor/km continuam livres para ajuste.
 */
function DeslocamentoDialog({
  onAdicionar,
}: {
  onAdicionar: (data: { descricao: string; valorCentavos: number }) => void;
}) {
  const [open, setOpen] = useState(false);
  const [destino, setDestino] = useState("");
  const [km, setKm] = useState("0");
  const [valorKm, setValorKm] = useState(DESLOCAMENTO_VALOR_KM_CENTAVOS);

  const kmNumero = Number(km) || 0;
  const totalCentavos = Math.round(kmNumero * 2 * valorKm);

  function selecionarDestino(nome: string) {
    setDestino(nome);
    const d = BIBLIOTECA_DESTINOS_DESLOCAMENTO.find((x) => x.nome === nome);
    if (d) setKm(String(d.distanciaKm));
  }

  function resetar() {
    setDestino("");
    setKm("0");
    setValorKm(DESLOCAMENTO_VALOR_KM_CENTAVOS);
  }

  function confirmar() {
    if (kmNumero <= 0) return;
    onAdicionar({
      descricao: `Deslocamento — ${destino || "km avulso"} (${kmNumero} km ida e volta)`,
      valorCentavos: totalCentavos,
    });
    setOpen(false);
    resetar();
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) resetar();
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          <Car className="size-3.5" />
          Deslocamento
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Custo de deslocamento</DialogTitle>
          <DialogDescription>
            Calculado por km rodado (ida e volta), partindo de Simões Filho. Escolha um destino comum em
            Salvador/Região Metropolitana ou informe o km manualmente.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="grid gap-1.5">
            <label className="text-sm font-medium">Destino (opcional)</label>
            <Select value={destino} onValueChange={selecionarDestino}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Selecione um destino comum" />
              </SelectTrigger>
              <SelectContent>
                {REGIOES_DESLOCAMENTO.map((regiao) => (
                  <SelectGroup key={regiao}>
                    <SelectLabel>{regiao}</SelectLabel>
                    {BIBLIOTECA_DESTINOS_DESLOCAMENTO.filter((d) => d.regiao === regiao).map((d) => (
                      <SelectItem key={d.nome} value={d.nome}>
                        {d.nome} — {d.distanciaKm} km
                      </SelectItem>
                    ))}
                  </SelectGroup>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-1.5">
              <label className="text-sm font-medium">Distância de ida (km)</label>
              <Input type="number" min="0" step="1" value={km} onChange={(e) => setKm(e.target.value)} />
            </div>
            <div className="grid gap-1.5">
              <label className="text-sm font-medium">Valor por km</label>
              <CurrencyInput value={valorKm} onChange={setValorKm} />
            </div>
          </div>
          <div className="bg-muted/40 flex items-center justify-between rounded-md border p-3 text-sm">
            <span className="text-muted-foreground">
              {kmNumero} km × 2 (ida e volta) × {formatCentavos(valorKm)}
            </span>
            <span className="text-base font-semibold">{formatCentavos(totalCentavos)}</span>
          </div>
        </div>
        <DialogFooter>
          <Button type="button" disabled={kmNumero <= 0} onClick={confirmar}>
            Adicionar ao orçamento
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function NovoOrcamentoClient({
  clientes,
  vendedores,
  templates,
  formasPagamento,
  configPadrao,
  custoFixoMensalCentavos,
  edicao,
  clienteInicialId,
  conversaId,
}: {
  clientes: { id: string; nome: string; enderecos: ClienteEnderecoResumo[] }[];
  vendedores: { id: string; nome: string; percentualComissao: number | null }[];
  templates: TemplateComposto[];
  formasPagamento: { id: string; nome: string; tarifaFinanceiraPercentual: number }[];
  configPadrao: {
    margemLucro: number;
    impostoPercentual: number;
    comissaoPercentual: number;
    overheadPercentual: number;
    tarifaFinanceiraPercentual: number;
  };
  custoFixoMensalCentavos: number;
  /** Presente quando esta tela está editando um orçamento existente (só permitido em rascunho), em vez de criar um novo. */
  edicao?: { orcamentoId: string; numero: number; dadosIniciais: OrcamentoInput };
  /** Cliente já escolhido — vem de "criar orçamento" a partir de uma conversa do WhatsApp. */
  clienteInicialId?: string;
  /** Conversa que originou o orçamento, gravada no vínculo para dar rastreabilidade. */
  conversaId?: string;
}) {
  const router = useRouter();
  const criar = useCreateOrcamento();
  const atualizar = useUpdateOrcamento(edicao?.orcamentoId ?? "");
  const salvando = edicao ? atualizar.isPending : criar.isPending;

  const form = useForm<OrcamentoInput>({
    resolver: zodResolver(orcamentoSchema),
    defaultValues: edicao?.dadosIniciais ?? {
      clienteId: clienteInicialId ?? "",
      conversaId: conversaId ?? "",
      vendedorId: "",
      atendenteId: "",
      enderecoEntregaId: "",
      validadeDias: 15,
      observacoes: "",
      observacoesProducao: "",
      observacoesFinanceiro: "",
      trabalho: "",
      logistica: "",
      campanha: "",
      formaPagamentoId: "",
      formaPagamento: "",
      condicoesPagamento: "",
      tipoFaturamento: "",
      margemLucro: configPadrao.margemLucro,
      impostoPercentual: configPadrao.impostoPercentual,
      comissaoPercentual: configPadrao.comissaoPercentual,
      overheadPercentual: configPadrao.overheadPercentual,
      tarifaFinanceiraPercentual: configPadrao.tarifaFinanceiraPercentual,
      descontoCentavos: 0,
      itens: [],
      comissionados: [],
      custosAdicionais: [],
    },
  });

  const { fields, append, remove } = useFieldArray({ control: form.control, name: "itens" });
  const sugerirItens = useSugerirItensOrcamento();
  const {
    fields: fieldsComissionados,
    append: appendComissionado,
    remove: removeComissionado,
  } = useFieldArray({ control: form.control, name: "comissionados" });
  const {
    fields: fieldsCustosAdicionais,
    append: appendCustoAdicional,
    remove: removeCustoAdicional,
  } = useFieldArray({ control: form.control, name: "custosAdicionais" });

  const clienteIdSelecionado = useWatch({ control: form.control, name: "clienteId" });
  const clienteSelecionado = clientes.find((c) => c.id === clienteIdSelecionado);

  const valoresItens = useWatch({ control: form.control, name: "itens" }) ?? [];
  const margemLucro = useWatch({ control: form.control, name: "margemLucro" });
  const impostoPercentual = useWatch({ control: form.control, name: "impostoPercentual" });
  const comissaoPercentual = useWatch({ control: form.control, name: "comissaoPercentual" });
  const overheadPercentual = useWatch({ control: form.control, name: "overheadPercentual" });
  const tarifaFinanceiraPercentual = useWatch({ control: form.control, name: "tarifaFinanceiraPercentual" });
  const descontoCentavos = useWatch({ control: form.control, name: "descontoCentavos" });
  const comissionadosValores = useWatch({ control: form.control, name: "comissionados" }) ?? [];

  const config = useMemo(
    () => ({
      margemLucro: margemLucro || 0,
      impostoPercentual: impostoPercentual || 0,
      comissaoVendedor: comissaoPercentual || 0,
      overheadPercentual: overheadPercentual || 0,
    }),
    [margemLucro, impostoPercentual, comissaoPercentual, overheadPercentual],
  );

  const taxaTotal = taxaTotalPercentual(config);
  const taxaInvalida = taxaTotal >= 1;

  const resultadosItens = useMemo(() => {
    return valoresItens.map((item) => {
      if (item.precoManualCentavos != null) {
        if (!item.quantidade) return null;
        return calcularItemVendaDireta(item.custoManualCentavos ?? 0, item.precoManualCentavos, item.quantidade, {
          margemLucro: config.margemLucro,
          impostoPercentual: config.impostoPercentual,
        });
      }

      const template = templates.find((t) => t.id === item.produtoTemplateId);
      if (!template || !item.quantidade) return null;

      const areaM2 =
        template.unidadeBase === "M2" && item.largura && item.altura
          ? calcularAreaM2(item.largura, item.altura, item.quantidade)
          : null;
      const quantidadeUnidadeBase = areaM2 ?? item.quantidade;
      const faixaAplicada = encontrarFaixaPreco(template.faixasPreco, quantidadeUnidadeBase);

      return calcularItem({
        composicaoInsumos: template.composicaoInsumos,
        composicaoServicos: template.composicaoServicos.map((cs) => ({
          quantidadePorUnidadeBase: cs.quantidadePorUnidadeBase,
          servico: {
            custoMaoDeObraHoraCentavos: cs.servico.custoMaoDeObraHoraCentavos,
            unidadeReferencia: cs.servico.unidadeReferencia as UnidadeReferenciaServico,
            maquina: cs.servico.maquina,
          },
        })),
        quantidadeUnidadeBase,
        config,
        dimensoes:
          item.largura && item.altura
            ? { larguraMetros: item.largura, alturaMetros: item.altura, quantidadePecas: item.quantidade }
            : undefined,
        precoManualPorUnidadeBaseCentavos: faixaAplicada?.precoVendaCentavos,
      });
    });
  }, [valoresItens, templates, config]);

  const custosAdicionaisValores = useWatch({ control: form.control, name: "custosAdicionais" }) ?? [];
  const custosAdicionaisTotalCentavos = custosAdicionaisValores.reduce(
    (soma, c) => soma + valorCustoAdicional(c),
    0,
  );
  // O vendedor escolhe, por custo adicional, se ele aparece como linha própria no
  // orçamento (somado direto ao total) ou é diluído no preço dos itens — nos dois
  // casos é efetivamente cobrado, só muda como aparece no documento.
  const custosVisiveisCentavos = custosAdicionaisValores
    .filter((c) => !c.diluirNosItens)
    .reduce((soma, c) => soma + valorCustoAdicional(c), 0);
  const custosDiluirCentavos = custosAdicionaisTotalCentavos - custosVisiveisCentavos;

  const itensAjustados = diluirCustoNosItens(
    resultadosItens.map((r, i) => ({
      precoTotalCentavos: r?.precoTotalCentavos ?? 0,
      quantidade: valoresItens[i]?.quantidade || 1,
    })),
    custosDiluirCentavos,
  );
  const subtotalCentavos = itensAjustados.reduce((soma, i) => soma + i.precoTotalCentavos, 0);
  const totalCentavos = Math.max(0, subtotalCentavos + custosVisiveisCentavos - (descontoCentavos || 0));

  const custoDosItensCentavos = resultadosItens.reduce((soma, r) => soma + (r?.custoTotalCentavos ?? 0), 0);
  const custoTotalOrcamento = custoDosItensCentavos + custosAdicionaisTotalCentavos;
  // Comissão e imposto "reais" incidem sobre o que efetivamente será faturado
  // (totalCentavos, já líquido do desconto) — não sobre o subtotal teórico.
  const comissaoRealCentavos = Math.round(totalCentavos * (comissaoPercentual || 0));
  const impostoRealCentavos = Math.round(totalCentavos * (impostoPercentual || 0));

  const comissoesInternasCentavos = comissionadosValores
    .filter((c) => c.tipo === "INTERNA")
    .reduce((soma, c) => soma + Math.round(totalCentavos * (c.percentual || 0)), 0);
  const comissoesExternasCentavos = comissionadosValores
    .filter((c) => c.tipo === "EXTERNA")
    .reduce((soma, c) => soma + Math.round(totalCentavos * (c.percentual || 0)), 0);
  const horaHomemCentavos = custosAdicionaisValores
    .filter((c) => c.tipo === "HORA_HOMEM")
    .reduce((soma, c) => soma + Math.round((c.horas || 0) * (c.valorHoraCentavos || 0)), 0);
  const custosDiversosCentavos = custosAdicionaisValores
    .filter((c) => c.tipo === "DIVERSO")
    .reduce((soma, c) => soma + (c.valorCentavos || 0), 0);
  const tarifaFinanceiraCentavos = Math.round(totalCentavos * (tarifaFinanceiraPercentual || 0));

  const categorizacao = categorizarCustos({
    custoMateriaisCentavos: resultadosItens.reduce((s, r) => s + (r?.custoMateriaisCentavos ?? 0), 0),
    custoConsumiveisCentavos: resultadosItens.reduce((s, r) => s + (r?.custoConsumiveisCentavos ?? 0), 0),
    custoMaoDeObraCentavos: resultadosItens.reduce((s, r) => s + (r?.custoMaoDeObraCentavos ?? 0), 0),
    custoMaquinaCentavos: resultadosItens.reduce((s, r) => s + (r?.custoMaquinaCentavos ?? 0), 0),
    overheadCentavos: resultadosItens.reduce((s, r) => s + (r?.overheadCentavos ?? 0), 0),
    impostoCentavos: impostoRealCentavos,
    comissoesInternasCentavos,
    comissoesExternasCentavos,
    tarifaFinanceiraCentavos,
    horaHomemCentavos,
    custosDiversosCentavos,
    descontoCentavos: descontoCentavos || 0,
    totalCentavos,
  });
  const contribuicao = calcularContribuicaoCustoFixo(categorizacao, custoFixoMensalCentavos);
  // Fonte única de verdade para "lucro real": vem da mesma categorização usada no
  // gráfico de composição de custos, já descontando tarifa financeira e terceirizados —
  // evita mostrar dois números de margem diferentes na mesma tela.
  const lucroLiquidoRealCentavos = categorizacao.margemLiquidaCentavos;
  const margemLiquidaRealPercentual = totalCentavos > 0 ? lucroLiquidoRealCentavos / totalCentavos : 0;

  async function onSubmit(values: OrcamentoInput) {
    try {
      if (edicao) {
        await atualizar.mutateAsync(values);
        toast.success("Orçamento atualizado");
        router.push(`/orcamentos/${edicao.orcamentoId}`);
      } else {
        const criado = await criar.mutateAsync(values);
        toast.success("Orçamento criado");
        router.push(`/orcamentos/${criado.id}`);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  return (
    <div className="grid gap-4">
      <div>
        <h1 className="text-2xl font-semibold">{edicao ? `Editar orçamento #${edicao.numero}` : "Novo orçamento"}</h1>
        <p className="text-muted-foreground">
          O preço de cada item é calculado automaticamente pelo motor de precificação
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
          <div className="bg-card/95 ring-foreground/10 sticky top-0 z-10 grid grid-cols-2 items-center gap-3 rounded-xl px-4 py-2.5 shadow-sm ring-1 backdrop-blur sm:flex sm:justify-between">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
              <div>
                <span className="text-muted-foreground">Itens: </span>
                <span className="font-medium">{fields.length}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Total: </span>
                <span className="font-semibold">{formatCentavos(totalCentavos)}</span>
              </div>
              <div className="hidden sm:block">
                <span className="text-muted-foreground">Margem real: </span>
                <span
                  className={cn(
                    "font-semibold",
                    lucroLiquidoRealCentavos < 0 ? "text-destructive" : "text-emerald-600 dark:text-emerald-400",
                  )}
                >
                  {formatPercentual(margemLiquidaRealPercentual)}
                </span>
              </div>
            </div>
            <Button
              type="submit"
              size="sm"
              className="col-span-2 sm:col-span-1"
              disabled={salvando || fields.length === 0 || taxaInvalida}
            >
              {salvando ? "Salvando..." : "Salvar orçamento"}
            </Button>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Dados gerais</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4">
              <div className="grid grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="clienteId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Cliente</FormLabel>
                      <Select
                        onValueChange={(v) => {
                          field.onChange(v);
                          form.setValue("enderecoEntregaId", "");
                        }}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Selecione um cliente" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {clientes.map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.nome}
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
                  name="vendedorId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Vendedor</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Selecione um vendedor" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {vendedores.map((v) => (
                            <SelectItem key={v.id} value={v.id}>
                              {v.nome}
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
                  name="atendenteId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Atendente</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Selecione (opcional)" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {vendedores.map((v) => (
                            <SelectItem key={v.id} value={v.id}>
                              {v.nome}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="margemLucro"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Margem (%)</FormLabel>
                      <FormControl>
                        <PercentInput value={field.value} onChange={field.onChange} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="impostoPercentual"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Imposto (%)</FormLabel>
                      <FormControl>
                        <PercentInput value={field.value} onChange={field.onChange} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="comissaoPercentual"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Comissão (%)</FormLabel>
                      <FormControl>
                        <PercentInput value={field.value} onChange={field.onChange} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="overheadPercentual"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Overhead (%)</FormLabel>
                      <FormControl>
                        <PercentInput value={field.value} onChange={field.onChange} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="tarifaFinanceiraPercentual"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tarifa financeira (%)</FormLabel>
                      <FormControl>
                        <PercentInput value={field.value} onChange={field.onChange} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="validadeDias"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Validade (dias)</FormLabel>
                      <FormControl>
                        <Input type="number" min="1" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {taxaInvalida && (
                <div className="text-destructive flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm">
                  <AlertTriangle className="size-4 shrink-0" />
                  Margem + imposto + comissão somam {formatPercentual(taxaTotal)} — precisa ser menor que 100% para
                  o preço poder ser calculado.
                </div>
              )}

              <div className="grid grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="observacoes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Observações para o cliente</FormLabel>
                      <FormControl>
                        <Textarea rows={3} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="observacoesProducao"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Observações para a produção</FormLabel>
                      <FormControl>
                        <Textarea rows={3} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="observacoesFinanceiro"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Observações para o financeiro</FormLabel>
                      <FormControl>
                        <Textarea rows={3} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Dados comerciais</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4">
              <div className="grid grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="trabalho"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Trabalho</FormLabel>
                      <FormControl>
                        <Input placeholder="Fachada, Adesivação..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="logistica"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Logística</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Selecione" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {LOGISTICA_OPCOES.map((op) => (
                            <SelectItem key={op} value={op}>
                              {op}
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
                  name="campanha"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Campanha</FormLabel>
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
                name="enderecoEntregaId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Endereço de entrega</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value} disabled={!clienteSelecionado}>
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue
                            placeholder={
                              clienteSelecionado
                                ? "Selecione um endereço do cliente (opcional)"
                                : "Selecione o cliente primeiro"
                            }
                          />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {clienteSelecionado?.enderecos.map((e) => (
                          <SelectItem key={e.id} value={e.id}>
                            {e.logradouro}
                            {e.numero ? `, ${e.numero}` : ""} — {e.cidade}/{e.uf}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="formaPagamentoId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Forma de pagamento</FormLabel>
                      <Select
                        onValueChange={(v) => {
                          field.onChange(v === "NENHUMA" ? "" : v);
                          const forma = formasPagamento.find((f) => f.id === v);
                          if (forma) form.setValue("tarifaFinanceiraPercentual", forma.tarifaFinanceiraPercentual);
                        }}
                        value={field.value || "NENHUMA"}
                      >
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="NENHUMA">Nenhuma / outra</SelectItem>
                          {formasPagamento.map((f) => (
                            <SelectItem key={f.id} value={f.id}>
                              {f.nome}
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
                  name="condicoesPagamento"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Condições de pagamento</FormLabel>
                      <FormControl>
                        <Input placeholder="50% | 50%, à vista..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="tipoFaturamento"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Faturamento</FormLabel>
                      <FormControl>
                        <Input placeholder="NF Serviços, NF Produto..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Comissões / Premiações</CardTitle>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => appendComissionado({ tipo: "INTERNA", funcionarioId: "", nomeExterno: "", percentual: 0 })}
              >
                <Plus className="size-3.5" />
                Incluir novo
              </Button>
            </CardHeader>
            <CardContent className="grid gap-3">
              {fieldsComissionados.length === 0 && (
                <p className="text-muted-foreground text-sm">Nenhum comissionado adicionado.</p>
              )}
              {fieldsComissionados.map((fieldItem, index) => {
                const tipo = form.watch(`comissionados.${index}.tipo`);
                return (
                  <div key={fieldItem.id} className="flex items-end gap-2 rounded-md border p-3">
                    <FormField
                      control={form.control}
                      name={`comissionados.${index}.tipo`}
                      render={({ field }) => (
                        <FormItem className="w-32">
                          <FormLabel className="text-xs">Tipo</FormLabel>
                          <Select
                            onValueChange={(v) => {
                              field.onChange(v);
                              form.setValue(`comissionados.${index}.funcionarioId`, "");
                              form.setValue(`comissionados.${index}.nomeExterno`, "");
                            }}
                            value={field.value}
                          >
                            <FormControl>
                              <SelectTrigger className="w-full">
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="INTERNA">Interno</SelectItem>
                              <SelectItem value="EXTERNA">Externo</SelectItem>
                            </SelectContent>
                          </Select>
                        </FormItem>
                      )}
                    />
                    {tipo === "EXTERNA" ? (
                      <FormField
                        control={form.control}
                        name={`comissionados.${index}.nomeExterno`}
                        render={({ field }) => (
                          <FormItem className="flex-1">
                            <FormLabel className="text-xs">Nome</FormLabel>
                            <FormControl>
                              <Input placeholder="Nome do agente externo" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    ) : (
                      <FormField
                        control={form.control}
                        name={`comissionados.${index}.funcionarioId`}
                        render={({ field }) => (
                          <FormItem className="flex-1">
                            <FormLabel className="text-xs">Funcionário</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl>
                                <SelectTrigger className="w-full">
                                  <SelectValue placeholder="Selecione" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {vendedores.map((v) => (
                                  <SelectItem key={v.id} value={v.id}>
                                    {v.nome}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}
                    <FormField
                      control={form.control}
                      name={`comissionados.${index}.percentual`}
                      render={({ field }) => (
                        <FormItem className="w-28">
                          <FormLabel className="text-xs">Percentual</FormLabel>
                          <FormControl>
                            <PercentInput value={field.value} onChange={field.onChange} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button type="button" variant="ghost" size="icon" onClick={() => removeComissionado(index)}>
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Custos diversos e hora homem</CardTitle>
              <div className="flex gap-2">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button type="button" variant="outline" size="sm">
                      <Plus className="size-3.5" />
                      Custo diverso
                      <ChevronDown className="size-3.5 opacity-60" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-72">
                    <DropdownMenuItem
                      onClick={() =>
                        appendCustoAdicional({
                          tipo: "DIVERSO",
                          descricao: "",
                          valorCentavos: 0,
                          horas: undefined,
                          valorHoraCentavos: undefined,
                          diluirNosItens: false,
                        })
                      }
                    >
                      Personalizado (em branco)
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    {BIBLIOTECA_CUSTOS_DIVERSOS.map((item) => (
                      <DropdownMenuItem
                        key={item.nome}
                        onClick={() =>
                          appendCustoAdicional({
                            tipo: "DIVERSO",
                            descricao: item.nome,
                            valorCentavos: item.valorCentavos,
                            horas: undefined,
                            valorHoraCentavos: undefined,
                            diluirNosItens: false,
                          })
                        }
                      >
                        <span className="flex-1">{item.nome}</span>
                        <span className="text-muted-foreground text-xs">{formatCentavos(item.valorCentavos)}</span>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button type="button" variant="outline" size="sm">
                      <Plus className="size-3.5" />
                      Hora homem
                      <ChevronDown className="size-3.5 opacity-60" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-72">
                    <DropdownMenuItem
                      onClick={() =>
                        appendCustoAdicional({
                          tipo: "HORA_HOMEM",
                          descricao: "",
                          valorCentavos: 0,
                          horas: 1,
                          valorHoraCentavos: 0,
                          diluirNosItens: false,
                        })
                      }
                    >
                      Personalizado (em branco)
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    {BIBLIOTECA_HORA_HOMEM.map((item) => (
                      <DropdownMenuItem
                        key={item.nome}
                        onClick={() =>
                          appendCustoAdicional({
                            tipo: "HORA_HOMEM",
                            descricao: item.nome,
                            valorCentavos: item.valorHoraCentavos,
                            horas: 1,
                            valorHoraCentavos: item.valorHoraCentavos,
                            diluirNosItens: false,
                          })
                        }
                      >
                        <span className="flex-1">{item.nome}</span>
                        <span className="text-muted-foreground text-xs">{formatCentavos(item.valorHoraCentavos)}/h</span>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
                <DeslocamentoDialog
                  onAdicionar={(data) =>
                    appendCustoAdicional({
                      tipo: "DIVERSO",
                      descricao: data.descricao,
                      valorCentavos: data.valorCentavos,
                      horas: undefined,
                      valorHoraCentavos: undefined,
                      diluirNosItens: false,
                    })
                  }
                />
              </div>
            </CardHeader>
            <CardContent className="grid gap-3">
              {fieldsCustosAdicionais.length === 0 && (
                <p className="text-muted-foreground text-sm">Nenhum custo adicional cadastrado.</p>
              )}
              {fieldsCustosAdicionais.map((fieldItem, index) => {
                const tipo = form.watch(`custosAdicionais.${index}.tipo`);
                const horas = form.watch(`custosAdicionais.${index}.horas`);
                const valorHora = form.watch(`custosAdicionais.${index}.valorHoraCentavos`);
                return (
                  <div key={fieldItem.id} className="grid gap-2 rounded-md border p-3">
                  <div className="flex items-end gap-2">
                    <FormField
                      control={form.control}
                      name={`custosAdicionais.${index}.descricao`}
                      render={({ field }) => (
                        <FormItem className="flex-1">
                          <FormLabel className="text-xs">
                            {tipo === "HORA_HOMEM" ? "Descrição (hora homem)" : "Descrição (custo diverso)"}
                          </FormLabel>
                          <FormControl>
                            <Input placeholder="Ex.: Frete especial, instalação extra..." {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    {tipo === "HORA_HOMEM" ? (
                      <>
                        <FormField
                          control={form.control}
                          name={`custosAdicionais.${index}.horas`}
                          render={({ field }) => (
                            <FormItem className="w-24">
                              <FormLabel className="text-xs">Horas</FormLabel>
                              <FormControl>
                                <Input type="number" min="0" step="0.5" {...field} value={field.value ?? ""} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`custosAdicionais.${index}.valorHoraCentavos`}
                          render={({ field }) => (
                            <FormItem className="w-32">
                              <FormLabel className="text-xs">Valor/hora</FormLabel>
                              <FormControl>
                                <CurrencyInput value={field.value ?? 0} onChange={field.onChange} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <div className="w-28 pb-2 text-sm">
                          <div className="text-muted-foreground text-xs">Total</div>
                          <div className="font-medium">
                            {formatCentavos(Math.round((horas || 0) * (valorHora || 0)))}
                          </div>
                        </div>
                      </>
                    ) : (
                      <FormField
                        control={form.control}
                        name={`custosAdicionais.${index}.valorCentavos`}
                        render={({ field }) => (
                          <FormItem className="w-32">
                            <FormLabel className="text-xs">Valor</FormLabel>
                            <FormControl>
                              <CurrencyInput value={field.value} onChange={field.onChange} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}
                    <Button type="button" variant="ghost" size="icon" onClick={() => removeCustoAdicional(index)}>
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                  <FormField
                    control={form.control}
                    name={`custosAdicionais.${index}.diluirNosItens`}
                    render={({ field }) => (
                      <label className="flex items-center gap-2 text-xs">
                        <Checkbox checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} />
                        <span className="text-muted-foreground">
                          Diluir no preço dos itens (não aparece como linha separada no orçamento)
                        </span>
                      </label>
                    )}
                  />
                  </div>
                );
              })}
              {fieldsCustosAdicionais.length > 0 && (
                <div className="grid gap-1 border-t pt-2 text-sm">
                  {custosVisiveisCentavos > 0 && (
                    <div className="flex justify-between text-muted-foreground">
                      <span>No orçamento (linha própria)</span>
                      <span>{formatCentavos(custosVisiveisCentavos)}</span>
                    </div>
                  )}
                  {custosDiluirCentavos > 0 && (
                    <div className="flex justify-between text-muted-foreground">
                      <span>Diluído no preço dos itens</span>
                      <span>{formatCentavos(custosDiluirCentavos)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-medium">
                    <span>Total de custos adicionais</span>
                    <span>{formatCentavos(custosAdicionaisTotalCentavos)}</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Itens</CardTitle>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    append({
                      produtoTemplateId: "",
                      descricao: "",
                      quantidade: 1,
                      largura: undefined,
                      altura: undefined,
                      custoManualCentavos: undefined,
                      precoManualCentavos: undefined,
                    })
                  }
                >
                  <Plus className="size-3.5" />
                  Adicionar item
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    append({
                      produtoTemplateId: "",
                      descricao: "",
                      quantidade: 1,
                      largura: undefined,
                      altura: undefined,
                      custoManualCentavos: 0,
                      precoManualCentavos: 0,
                    })
                  }
                >
                  <Plus className="size-3.5" />
                  Venda direta
                </Button>
                <SugestaoTextoDialog<{ itens: SugestaoItemOrcamento[] }>
                  titulo="Sugerir itens com IA"
                  descricao="Descreva o que o cliente pediu — a IA identifica quais produtos cadastrados combinam e sugere quantidade/medidas. O preço continua sendo calculado normalmente ao salvar."
                  placeholder="Ex.: 5 banners de 2x1m em lona e 200 cartões de visita"
                  aplicarLabel="Aplicar itens"
                  onGerar={(descricaoLivre) => sugerirItens.mutateAsync(descricaoLivre)}
                  renderPreview={(resultado) =>
                    resultado.itens.length === 0 ? (
                      <p className="text-muted-foreground text-sm">
                        Nenhum produto cadastrado corresponde a essa descrição.
                      </p>
                    ) : (
                      <ul className="grid gap-1 text-sm">
                        {resultado.itens.map((item, i) => {
                          const template = templates.find((t) => t.id === item.produtoTemplateId);
                          return (
                            <li key={i}>
                              <span className="font-medium">{template?.nome ?? item.descricao}</span>
                              {" — "}
                              {item.quantidade}
                              {template?.unidadeBase === "M2" && item.largura && item.altura
                                ? ` × ${item.largura}m × ${item.altura}m`
                                : ""}
                            </li>
                          );
                        })}
                      </ul>
                    )
                  }
                  onAplicar={(resultado) => {
                    for (const item of resultado.itens) {
                      append({
                        produtoTemplateId: item.produtoTemplateId,
                        descricao: item.descricao,
                        quantidade: item.quantidade,
                        largura: item.largura ?? undefined,
                        altura: item.altura ?? undefined,
                        custoManualCentavos: undefined,
                        precoManualCentavos: undefined,
                      });
                    }
                    toast.success(`${resultado.itens.length} item(ns) adicionado(s) — revise antes de salvar`);
                  }}
                />
              </div>
            </CardHeader>
            <CardContent className="grid gap-4">
              {fields.length === 0 && (
                <p className="text-muted-foreground text-sm">Nenhum item adicionado ainda.</p>
              )}
              {fields.map((fieldItem, index) => {
                const templateId = form.watch(`itens.${index}.produtoTemplateId`);
                const template = templates.find((t) => t.id === templateId);
                const resultado = resultadosItens[index];
                const precoManual = form.watch(`itens.${index}.precoManualCentavos`);
                const isVendaDireta = precoManual != null;

                const larguraItem = form.watch(`itens.${index}.largura`);
                const alturaItem = form.watch(`itens.${index}.altura`);
                const quantidadeItem = form.watch(`itens.${index}.quantidade`);
                const areaM2Item =
                  template?.unidadeBase === "M2" && larguraItem && alturaItem
                    ? calcularAreaM2(larguraItem, alturaItem, quantidadeItem)
                    : null;
                const faixaAplicadaItem = template
                  ? encontrarFaixaPreco(template.faixasPreco, areaM2Item ?? quantidadeItem ?? 0)
                  : null;

                return (
                  <div key={fieldItem.id} className="grid gap-3 rounded-md border p-3">
                    {isVendaDireta ? (
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <div className="text-muted-foreground text-xs font-medium">Venda direta (avulso)</div>
                          <p className="text-muted-foreground text-xs">
                            Item sem template — custo e preço informados manualmente, sem rateio de overhead.
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => remove(index)}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-2">
                        <FormField
                          control={form.control}
                          name={`itens.${index}.produtoTemplateId`}
                          render={({ field }) => (
                            <FormItem className="flex-1">
                              <FormLabel>Produto</FormLabel>
                              <Select
                                onValueChange={(v) => {
                                  field.onChange(v);
                                  const t = templates.find((tp) => tp.id === v);
                                  if (t) form.setValue(`itens.${index}.descricao`, t.nome);
                                }}
                                value={field.value}
                              >
                                <FormControl>
                                  <SelectTrigger className="w-full">
                                    <SelectValue placeholder="Selecione um produto" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {templates.map((t) => (
                                    <SelectItem key={t.id} value={t.id}>
                                      {t.nome}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="mt-6"
                          onClick={() => remove(index)}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    )}

                    <FormField
                      control={form.control}
                      name={`itens.${index}.descricao`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Descrição</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {isVendaDireta ? (
                      <div className="grid grid-cols-3 gap-3">
                        <FormField
                          control={form.control}
                          name={`itens.${index}.quantidade`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Quantidade</FormLabel>
                              <FormControl>
                                <Input type="number" min="0" step="0.01" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`itens.${index}.custoManualCentavos`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Custo unitário</FormLabel>
                              <FormControl>
                                <CurrencyInput value={field.value ?? 0} onChange={field.onChange} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`itens.${index}.precoManualCentavos`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Preço unitário de venda</FormLabel>
                              <FormControl>
                                <CurrencyInput value={field.value ?? 0} onChange={field.onChange} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    ) : (
                      <div className="grid grid-cols-3 gap-3">
                        <FormField
                          control={form.control}
                          name={`itens.${index}.quantidade`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Quantidade (peças)</FormLabel>
                              <FormControl>
                                <Input type="number" min="0" step="0.01" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        {template?.unidadeBase === "M2" && (
                          <>
                            <FormField
                              control={form.control}
                              name={`itens.${index}.largura`}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Largura (m)</FormLabel>
                                  <FormControl>
                                    <Input
                                      type="number"
                                      min="0"
                                      step="0.01"
                                      value={field.value ?? ""}
                                      onChange={(e) =>
                                        field.onChange(e.target.value === "" ? undefined : e.target.value)
                                      }
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name={`itens.${index}.altura`}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Altura (m)</FormLabel>
                                  <FormControl>
                                    <Input
                                      type="number"
                                      min="0"
                                      step="0.01"
                                      value={field.value ?? ""}
                                      onChange={(e) =>
                                        field.onChange(e.target.value === "" ? undefined : e.target.value)
                                      }
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </>
                        )}
                      </div>
                    )}

                    {resultado && (
                      <div className="bg-muted/40 grid gap-2 rounded-md px-3 py-2 text-sm">
                        <div className="grid grid-cols-5 gap-2 text-xs">
                          <div>
                            <div className="text-muted-foreground">Materiais</div>
                            <div className="font-medium">{formatCentavos(resultado.custoMateriaisCentavos)}</div>
                          </div>
                          <div>
                            <div className="text-muted-foreground">Consumíveis</div>
                            <div className="font-medium">{formatCentavos(resultado.custoConsumiveisCentavos)}</div>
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
                            <div className="text-muted-foreground">Overhead</div>
                            <div className="font-medium">{formatCentavos(resultado.overheadCentavos)}</div>
                          </div>
                        </div>
                        <Separator />
                        <div className="grid grid-cols-4 gap-2 text-xs">
                          <div>
                            <div className="text-muted-foreground">Lucro</div>
                            <div className="font-medium">{formatCentavos(resultado.lucroCentavos)}</div>
                          </div>
                          <div>
                            <div className="text-muted-foreground">Imposto</div>
                            <div className="font-medium">{formatCentavos(resultado.impostoCentavos)}</div>
                          </div>
                          <div>
                            <div className="text-muted-foreground">Comissão</div>
                            <div className="font-medium">{formatCentavos(resultado.comissaoCentavos)}</div>
                          </div>
                          <div>
                            <div className="text-muted-foreground">Custo total</div>
                            <div className="font-medium">{formatCentavos(resultado.custoTotalCentavos)}</div>
                          </div>
                        </div>
                        <Separator />
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground text-xs">
                            Preço final do item
                            {faixaAplicadaItem && (
                              <span className="ml-1.5 text-emerald-600 dark:text-emerald-400">
                                (faixa de preço aplicada)
                              </span>
                            )}
                          </span>
                          <span className="font-semibold">{formatCentavos(resultado.precoTotalCentavos)}</span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
              {form.formState.errors.itens && !Array.isArray(form.formState.errors.itens) && (
                <p className="text-destructive text-sm">{form.formState.errors.itens.message}</p>
              )}
            </CardContent>
          </Card>

          {totalCentavos > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Composição de custos</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3">
                <ComposicaoCustosChart categorizacao={categorizacao} totalCentavos={totalCentavos} />
                {custoFixoMensalCentavos > 0 && (
                  <p className="text-muted-foreground text-xs">
                    Esse trabalho contribui com {formatCentavos(contribuicao.contribuicaoCentavos)} (
                    {(contribuicao.percentualDoMensal * 100).toFixed(2)}% do seu custo fixo mensal de{" "}
                    {formatCentavos(custoFixoMensalCentavos)}) para pagar os custos fixos da empresa.
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Resumo</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">
                  Subtotal (itens{custosDiluirCentavos > 0 ? ", já com custos diluídos" : ""})
                </span>
                <span>{formatCentavos(subtotalCentavos)}</span>
              </div>
              {custosVisiveisCentavos > 0 && (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Custos adicionais (no orçamento)</span>
                  <span>{formatCentavos(custosVisiveisCentavos)}</span>
                </div>
              )}
              <FormField
                control={form.control}
                name="descontoCentavos"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between space-y-0">
                    <FormLabel>Desconto (R$)</FormLabel>
                    <FormControl>
                      <CurrencyInput value={field.value} onChange={field.onChange} className="max-w-32" />
                    </FormControl>
                  </FormItem>
                )}
              />
              <Separator />
              <div className="flex items-center justify-between text-lg font-semibold">
                <span>Total</span>
                <span>{formatCentavos(totalCentavos)}</span>
              </div>

              <Separator />
              <div className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                Margem real final
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Custo total (itens + adicionais)</span>
                  <span>{formatCentavos(custoTotalOrcamento)}</span>
                </div>
                {custosAdicionaisTotalCentavos > 0 && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">— dos quais custos adicionais</span>
                    <span>{formatCentavos(custosAdicionaisTotalCentavos)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Comissão</span>
                  <span>{formatCentavos(comissaoRealCentavos)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Imposto</span>
                  <span>{formatCentavos(impostoRealCentavos)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Margem planejada</span>
                  <span>{formatPercentual(margemLucro || 0)}</span>
                </div>
              </div>
              <div
                className={cn(
                  "flex items-center justify-between rounded-md border p-3",
                  lucroLiquidoRealCentavos < 0
                    ? "border-destructive/30 bg-destructive/5"
                    : (descontoCentavos || 0) > 0
                      ? "border-amber-500/30 bg-amber-500/5"
                      : "bg-muted/40",
                )}
              >
                <div>
                  <div className="text-xs font-medium">Lucro líquido real</div>
                  <div className="text-muted-foreground text-xs">
                    já considerando desconto, imposto e comissão
                  </div>
                </div>
                <div className="text-right">
                  <div
                    className={cn(
                      "font-semibold",
                      lucroLiquidoRealCentavos < 0 && "text-destructive",
                    )}
                  >
                    {formatCentavos(lucroLiquidoRealCentavos)}
                  </div>
                  <div className="text-xs">{formatPercentual(margemLiquidaRealPercentual)}</div>
                </div>
              </div>
              {(descontoCentavos || 0) > 0 && Math.abs(margemLiquidaRealPercentual - (margemLucro || 0)) > 0.001 && (
                <p className="text-muted-foreground text-xs">
                  O desconto está reduzindo a margem planejada de {formatPercentual(margemLucro || 0)} para{" "}
                  {formatPercentual(margemLiquidaRealPercentual)} de margem real.
                </p>
              )}

              <div>
                <Button type="submit" disabled={salvando || fields.length === 0 || taxaInvalida}>
                  {salvando ? "Salvando..." : "Salvar orçamento"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
      </Form>
    </div>
  );
}
