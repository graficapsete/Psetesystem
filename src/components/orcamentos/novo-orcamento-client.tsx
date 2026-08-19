"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { orcamentoSchema, type OrcamentoInput } from "@/lib/validators/orcamento.schema";
import { useCreateOrcamento } from "@/hooks/use-orcamentos";
import { CurrencyInput, PercentInput } from "@/components/precificacao/currency-input";
import { calcularItem, calcularAreaM2 } from "@/lib/pricing/engine";
import type { UnidadeReferenciaServico } from "@/lib/pricing/types";
import { formatCentavos } from "@/lib/utils";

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
}

export function NovoOrcamentoClient({
  clientes,
  vendedores,
  templates,
  configPadrao,
}: {
  clientes: { id: string; nome: string }[];
  vendedores: { id: string; nome: string; percentualComissao: number | null }[];
  templates: TemplateComposto[];
  configPadrao: {
    margemLucro: number;
    impostoPercentual: number;
    comissaoPercentual: number;
    overheadPercentual: number;
  };
}) {
  const router = useRouter();
  const criar = useCreateOrcamento();

  const form = useForm<OrcamentoInput>({
    resolver: zodResolver(orcamentoSchema),
    defaultValues: {
      clienteId: "",
      vendedorId: "",
      validadeDias: 15,
      observacoes: "",
      margemLucro: configPadrao.margemLucro,
      impostoPercentual: configPadrao.impostoPercentual,
      comissaoPercentual: configPadrao.comissaoPercentual,
      descontoCentavos: 0,
      itens: [],
    },
  });

  const { fields, append, remove } = useFieldArray({ control: form.control, name: "itens" });

  const valoresItens = useWatch({ control: form.control, name: "itens" }) ?? [];
  const margemLucro = useWatch({ control: form.control, name: "margemLucro" });
  const impostoPercentual = useWatch({ control: form.control, name: "impostoPercentual" });
  const comissaoPercentual = useWatch({ control: form.control, name: "comissaoPercentual" });
  const descontoCentavos = useWatch({ control: form.control, name: "descontoCentavos" });

  const config = useMemo(
    () => ({
      margemLucro,
      impostoPercentual,
      comissaoVendedor: comissaoPercentual,
      overheadPercentual: configPadrao.overheadPercentual,
    }),
    [margemLucro, impostoPercentual, comissaoPercentual, configPadrao.overheadPercentual],
  );

  const resultadosItens = useMemo(() => {
    return valoresItens.map((item) => {
      const template = templates.find((t) => t.id === item.produtoTemplateId);
      if (!template || !item.quantidade) return null;

      const areaM2 =
        template.unidadeBase === "M2" && item.largura && item.altura
          ? calcularAreaM2(item.largura, item.altura, item.quantidade)
          : null;
      const quantidadeUnidadeBase = areaM2 ?? item.quantidade;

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
      });
    });
  }, [valoresItens, templates, config]);

  const subtotalCentavos = resultadosItens.reduce((soma, r) => soma + (r?.precoTotalCentavos ?? 0), 0);
  const totalCentavos = Math.max(0, subtotalCentavos - (descontoCentavos || 0));

  async function onSubmit(values: OrcamentoInput) {
    try {
      const criado = await criar.mutateAsync(values);
      toast.success("Orçamento criado");
      router.push(`/orcamentos/${criado.id}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  return (
    <div className="grid gap-4">
      <div>
        <h1 className="text-2xl font-semibold">Novo orçamento</h1>
        <p className="text-muted-foreground">
          O preço de cada item é calculado automaticamente pelo motor de precificação
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Dados gerais</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="clienteId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Cliente</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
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
              </div>

              <div className="grid grid-cols-4 gap-4">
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

              <FormField
                control={form.control}
                name="observacoes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Observações</FormLabel>
                    <FormControl>
                      <Textarea rows={2} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Itens</CardTitle>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  append({ produtoTemplateId: "", descricao: "", quantidade: 1, largura: undefined, altura: undefined })
                }
              >
                <Plus className="size-3.5" />
                Adicionar item
              </Button>
            </CardHeader>
            <CardContent className="grid gap-4">
              {fields.length === 0 && (
                <p className="text-muted-foreground text-sm">Nenhum item adicionado ainda.</p>
              )}
              {fields.map((fieldItem, index) => {
                const templateId = form.watch(`itens.${index}.produtoTemplateId`);
                const template = templates.find((t) => t.id === templateId);
                const resultado = resultadosItens[index];

                return (
                  <div key={fieldItem.id} className="grid gap-3 rounded-md border p-3">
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

                    {resultado && (
                      <div className="bg-muted/40 flex items-center justify-between rounded-md px-3 py-2 text-sm">
                        <span className="text-muted-foreground">
                          Custo: {formatCentavos(resultado.custoTotalCentavos)}
                        </span>
                        <span className="font-medium">Preço: {formatCentavos(resultado.precoTotalCentavos)}</span>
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

          <Card>
            <CardHeader>
              <CardTitle>Resumo</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatCentavos(subtotalCentavos)}</span>
              </div>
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
              <div>
                <Button type="submit" disabled={criar.isPending || fields.length === 0}>
                  {criar.isPending ? "Salvando..." : "Salvar orçamento"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
      </Form>
    </div>
  );
}
