"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import {
  configuracaoPrecificacaoSchema,
  type ConfiguracaoPrecificacaoInput,
} from "@/lib/validators/precificacao.schema";
import { useConfiguracaoPrecificacao, useUpdateConfiguracaoPrecificacao } from "@/hooks/use-precificacao";
import { PercentInput } from "@/components/precificacao/currency-input";

export function ConfiguracaoClient({ initialData }: { initialData: ConfiguracaoPrecificacaoInput }) {
  const { data = initialData } = useConfiguracaoPrecificacao();
  const atualizar = useUpdateConfiguracaoPrecificacao();

  const form = useForm<ConfiguracaoPrecificacaoInput>({
    resolver: zodResolver(configuracaoPrecificacaoSchema),
    values: data,
  });

  async function onSubmit(values: ConfiguracaoPrecificacaoInput) {
    try {
      await atualizar.mutateAsync(values);
      toast.success("Configuração salva");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  const soma =
    form.watch("margemLucroPadrao") + form.watch("impostoPercentualPadrao") + form.watch("comissaoVendedorPadrao");

  return (
    <div className="grid gap-4 max-w-xl">
      <div>
        <h1 className="text-2xl font-semibold">Configuração de Precificação</h1>
        <p className="text-muted-foreground">Valores padrão usados no motor de cálculo dos orçamentos</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Parâmetros padrão</CardTitle>
          <CardDescription>
            Preço de venda = custo total / (1 − (margem + imposto + comissão)). A soma das três precisa ser
            menor que 100%.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
              <FormField
                control={form.control}
                name="margemLucroPadrao"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Margem de lucro padrão (%)</FormLabel>
                    <FormControl>
                      <PercentInput value={field.value} onChange={field.onChange} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="impostoPercentualPadrao"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Imposto padrão (%)</FormLabel>
                    <FormControl>
                      <PercentInput value={field.value} onChange={field.onChange} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="comissaoVendedorPadrao"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Comissão de vendedor padrão (%)</FormLabel>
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
                    <FormLabel>Overhead sobre custo direto (%)</FormLabel>
                    <FormControl>
                      <PercentInput value={field.value} onChange={field.onChange} />
                    </FormControl>
                    <FormDescription>
                      Cobre custos fixos não alocados a uma máquina específica (administrativo, aluguel etc).
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="tarifaFinanceiraPercentual"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tarifa financeira padrão (%)</FormLabel>
                    <FormControl>
                      <PercentInput value={field.value} onChange={field.onChange} />
                    </FormControl>
                    <FormDescription>
                      Taxas de cartão, boleto etc. Não entra no cálculo do preço de venda — só aparece no
                      detalhamento de custos do orçamento.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <p className={`text-sm ${soma >= 1 ? "text-destructive font-medium" : "text-muted-foreground"}`}>
                Soma margem + imposto + comissão: {(soma * 100).toFixed(1)}%
                {soma >= 1 && " — precisa ser menor que 100%"}
              </p>
              <FormField
                control={form.control}
                name="limiteDescontoAprovacaoPercentual"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Limite de desconto sem aprovação (%)</FormLabel>
                    <FormControl>
                      <PercentInput value={field.value} onChange={field.onChange} />
                    </FormControl>
                    <FormDescription>
                      Orçamentos com desconto acima deste percentual só podem ser aprovados por um
                      administrador — vendedores ficam bloqueados de aprovar o próprio desconto grande.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div>
                <Button type="submit" disabled={atualizar.isPending}>
                  {atualizar.isPending ? "Salvando..." : "Salvar"}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
