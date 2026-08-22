"use client";

import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAtualizarConfiguracaoIA, type ConfiguracaoIADetalhe } from "@/hooks/use-ia";
import type { ConfiguracaoIAInput } from "@/lib/validators/ia.schema";

const MODELOS = [
  { value: "gpt-4o-mini", label: "GPT-4o mini (recomendado, mais barato)" },
  { value: "gpt-4o", label: "GPT-4o" },
  { value: "gpt-4.1-mini", label: "GPT-4.1 mini" },
];

export function IaConfigClient({ initial }: { initial: ConfiguracaoIADetalhe }) {
  const atualizar = useAtualizarConfiguracaoIA();

  const form = useForm<ConfiguracaoIAInput>({
    defaultValues: {
      openaiApiKey: "",
      modelo: initial.modelo,
      ativo: initial.ativo,
    },
  });

  async function salvar(values: ConfiguracaoIAInput) {
    try {
      await atualizar.mutateAsync(values);
      form.resetField("openaiApiKey", { defaultValue: "" });
      toast.success("Configuração de IA salva");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  return (
    <div className="mx-auto grid max-w-2xl gap-6 p-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <Sparkles className="h-5 w-5" />
          Assistência de IA
        </h1>
        <p className="text-muted-foreground text-sm">
          Configure a chave da OpenAI para habilitar os botões &quot;Sugerir com IA&quot; em orçamentos, cadastro de
          insumos, PCP e financeiro. A IA nunca salva nada sozinha — sempre preenche uma sugestão para você revisar.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Credencial da OpenAI</CardTitle>
          <CardDescription>
            {initial.apiKeyConfigurada
              ? "Uma chave já está configurada. Preencha o campo abaixo só se quiser trocá-la."
              : "Gere uma chave em platform.openai.com/api-keys e cole aqui."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(salvar)} className="grid gap-4">
              <FormField
                control={form.control}
                name="openaiApiKey"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>API key</FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        placeholder={initial.apiKeyConfigurada ? "•••••••••••• (configurada)" : "sk-..."}
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>Fica cifrada no banco — nunca é exibida de volta.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="modelo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Modelo</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {MODELOS.map((m) => (
                          <SelectItem key={m.value} value={m.value}>
                            {m.label}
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
                name="ativo"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center gap-2 space-y-0">
                    <FormControl>
                      <Checkbox checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} />
                    </FormControl>
                    <FormLabel className="font-normal">Assistência de IA ativa</FormLabel>
                  </FormItem>
                )}
              />

              <Button type="submit" disabled={atualizar.isPending} className="w-fit">
                {atualizar.isPending ? "Salvando..." : "Salvar"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
