"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plug, Plus, Trash2, Copy, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarBadge } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/ui/status-badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import type { ConfiguracaoWhatsAppInput } from "@/lib/validators/whatsapp.schema";
import {
  useConfiguracaoWhatsApp,
  useAtualizarConfiguracaoWhatsApp,
  useConectarWhatsApp,
  useStatusWhatsApp,
  useQrCodeWhatsApp,
  useAddRegraChatbot,
  useRemoveRegraChatbot,
  type ConfiguracaoWhatsAppDetalhe,
} from "@/hooks/use-whatsapp";

const STATUS_LABEL: Record<string, string> = {
  DESCONECTADO: "Desconectado",
  CONECTANDO: "Conectando",
  CONECTADO: "Conectado",
};

export function WhatsAppConfigClient({ initialData }: { initialData: ConfiguracaoWhatsAppDetalhe }) {
  const { data = initialData } = useConfiguracaoWhatsApp();
  const conectado = data.status === "CONECTADO";

  return (
    <div className="grid max-w-3xl gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">WhatsApp</h1>
          <p className="text-muted-foreground">Conexão via Evolution API, chatbot e mensagens automáticas</p>
        </div>
        {conectado && data.numeroConectado && (
          <div className="flex items-center gap-2 rounded-full border bg-popover py-1 pr-3 pl-1.5">
            <Avatar size="sm">
              <AvatarFallback className="bg-emerald-500/15 text-emerald-600">
                <Smartphone className="size-3.5" />
              </AvatarFallback>
              <AvatarBadge className="bg-emerald-500" />
            </Avatar>
            <span className="text-sm font-medium">{data.numeroConectado}</span>
          </div>
        )}
      </div>

      <Tabs defaultValue="conexao">
        <TabsList>
          <TabsTrigger value="conexao">Conexão</TabsTrigger>
          <TabsTrigger value="chatbot">Chatbot</TabsTrigger>
          <TabsTrigger value="automacoes">Automações</TabsTrigger>
        </TabsList>
        <TabsContent value="conexao" className="mt-3">
          <ConexaoCard config={data} />
        </TabsContent>
        <TabsContent value="chatbot" className="mt-3">
          <ChatbotCard config={data} />
        </TabsContent>
        <TabsContent value="automacoes" className="mt-3">
          <AutomacoesCard config={data} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ConexaoCard({ config }: { config: ConfiguracaoWhatsAppDetalhe }) {
  const atualizar = useAtualizarConfiguracaoWhatsApp();
  const conectar = useConectarWhatsApp();
  const qc = useQueryClient();
  const [poll, setPoll] = useState(config.status !== "CONECTADO");
  const { data: status = config } = useStatusWhatsApp(poll);
  const [mostrarQr, setMostrarQr] = useState(false);
  const { data: qrData } = useQrCodeWhatsApp(mostrarQr && status.status !== "CONECTADO");
  const qr = qrData?.qr ?? null;

  const form = useForm<Pick<ConfiguracaoWhatsAppInput, "evolutionApiUrl" | "evolutionApiKey" | "instanceName">>({
    defaultValues: {
      evolutionApiUrl: config.evolutionApiUrl ?? "",
      evolutionApiKey: config.evolutionApiKey ?? "",
      instanceName: config.instanceName ?? "",
    },
  });

  async function salvarCredenciais(values: {
    evolutionApiUrl?: string;
    evolutionApiKey?: string;
    instanceName?: string;
  }) {
    try {
      await atualizar.mutateAsync(values);
      toast.success("Credenciais salvas");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  async function conectarAgora() {
    try {
      const resultado = await conectar.mutateAsync();
      qc.setQueryData(["whatsapp-qrcode"], { qr: resultado.qr });
      setMostrarQr(true);
      setPoll(true);
      toast.success("Escaneie o QR code no WhatsApp do número que vai atender — ele se renova sozinho");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao conectar");
    }
  }

  function copiarWebhookUrl() {
    const url = `${window.location.origin}/api/webhooks/whatsapp/${config.webhookToken}`;
    navigator.clipboard.writeText(url);
    toast.success("URL do webhook copiada");
  }

  const conectado = status.status === "CONECTADO";
  if (conectado && mostrarQr) setMostrarQr(false);
  if (conectado && poll) setPoll(false);

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <div>
          <CardTitle>Conexão com a Evolution API</CardTitle>
          <CardDescription>Cole a URL da sua instância e a API key, depois conecte escaneando o QR code.</CardDescription>
        </div>
        <StatusBadge tone={conectado ? "success" : status.status === "CONECTANDO" ? "warning" : "neutral"}>
          {STATUS_LABEL[status.status] ?? status.status}
        </StatusBadge>
      </CardHeader>
      <CardContent className="grid gap-4">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(salvarCredenciais)} className="grid gap-4">
            <FormField
              control={form.control}
              name="evolutionApiUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>URL da instância</FormLabel>
                  <FormControl>
                    <Input placeholder="https://sua-evolution-api.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="evolutionApiKey"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>API key</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="sua chave" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="instanceName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nome da instância</FormLabel>
                    <FormControl>
                      <Input placeholder="psete-whatsapp" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" variant="outline" disabled={atualizar.isPending}>
                {atualizar.isPending ? "Salvando..." : "Salvar credenciais"}
              </Button>
              <Button type="button" onClick={conectarAgora} disabled={conectar.isPending || conectado}>
                <Plug className="size-3.5" />
                {conectado ? "Conectado" : conectar.isPending ? "Conectando..." : "Conectar"}
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={copiarWebhookUrl}>
                <Copy className="size-3.5" />
                Copiar URL do webhook
              </Button>
            </div>
          </form>
        </Form>

        {qr?.base64 && !conectado && (
          <div className="grid justify-items-center gap-2 rounded-2xl border bg-muted/30 p-4">
            <p className="text-sm font-medium">Escaneie no WhatsApp (Aparelhos conectados)</p>
            {/* eslint-disable-next-line @next/next/no-img-element -- imagem base64 dinâmica vinda da Evolution API, sem otimização aplicável */}
            <img
              src={qr.base64.startsWith("data:") ? qr.base64 : `data:image/png;base64,${qr.base64}`}
              alt="QR code para conectar o WhatsApp"
              className="size-56 rounded-lg bg-white p-2"
            />
            <p className="text-muted-foreground flex items-center gap-1.5 text-xs">
              <span className="size-1.5 animate-pulse rounded-full bg-amber-500" />
              Aguardando conexão...
            </p>
          </div>
        )}

        {conectado && status.numeroConectado && (
          <p className="text-sm text-muted-foreground">
            Número conectado: <span className="font-medium text-foreground">{status.numeroConectado}</span>
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function ChatbotCard({ config }: { config: ConfiguracaoWhatsAppDetalhe }) {
  const atualizar = useAtualizarConfiguracaoWhatsApp();
  const adicionarRegra = useAddRegraChatbot();
  const removerRegra = useRemoveRegraChatbot();
  const [palavraChave, setPalavraChave] = useState("");
  const [resposta, setResposta] = useState("");

  const form = useForm<
    Pick<
      ConfiguracaoWhatsAppInput,
      "chatbotAtivo" | "horarioAtendimentoInicio" | "horarioAtendimentoFim" | "mensagemForaHorario" | "mensagemBoasVindas"
    >
  >({
    values: {
      chatbotAtivo: config.chatbotAtivo,
      horarioAtendimentoInicio: config.horarioAtendimentoInicio ?? "",
      horarioAtendimentoFim: config.horarioAtendimentoFim ?? "",
      mensagemForaHorario: config.mensagemForaHorario ?? "",
      mensagemBoasVindas: config.mensagemBoasVindas ?? "",
    },
  });

  async function salvar(values: Record<string, unknown>) {
    try {
      await atualizar.mutateAsync(values as ConfiguracaoWhatsAppInput);
      toast.success("Chatbot atualizado");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  async function adicionar() {
    if (!resposta.trim()) return;
    try {
      await adicionarRegra.mutateAsync({ palavraChave: palavraChave.trim(), resposta: resposta.trim() });
      setPalavraChave("");
      setResposta("");
      toast.success("Regra adicionada");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  async function excluir(id: string) {
    try {
      await removerRegra.mutateAsync(id);
      toast.success("Regra removida");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Chatbot</CardTitle>
        <CardDescription>
          Respostas automáticas baseadas em regras (não é IA generativa) — previsível e sob seu controle.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(salvar)} className="grid gap-4">
            <FormField
              control={form.control}
              name="chatbotAtivo"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center gap-2 space-y-0">
                  <FormControl>
                    <Checkbox checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} />
                  </FormControl>
                  <FormLabel className="font-normal">Chatbot ativo</FormLabel>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="mensagemBoasVindas"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Mensagem de boas-vindas (primeira mensagem de uma conversa nova)</FormLabel>
                  <FormControl>
                    <Textarea rows={2} placeholder="Olá! Sou o assistente da Psete..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="horarioAtendimentoInicio"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Horário de atendimento — início</FormLabel>
                    <FormControl>
                      <Input placeholder="08:00" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="horarioAtendimentoFim"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Horário de atendimento — fim</FormLabel>
                    <FormControl>
                      <Input placeholder="18:00" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="mensagemForaHorario"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Mensagem fora do horário de atendimento</FormLabel>
                  <FormControl>
                    <Textarea rows={2} placeholder="Nosso horário é de 08h às 18h..." {...field} />
                  </FormControl>
                  <FormDescription>Deixe os horários em branco para não aplicar essa regra.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div>
              <Button type="submit" variant="outline" disabled={atualizar.isPending}>
                {atualizar.isPending ? "Salvando..." : "Salvar chatbot"}
              </Button>
            </div>
          </form>
        </Form>

        <div className="grid gap-2 border-t pt-4">
          <h3 className="text-sm font-medium">Regras por palavra-chave</h3>
          <p className="text-muted-foreground text-xs">
            Quando o texto recebido contém a palavra-chave, responde com o texto configurado. Deixe a palavra-chave em
            branco para criar uma resposta padrão (fallback) quando nenhuma outra regra bater.
          </p>
          {config.regrasChatbot.length === 0 && (
            <p className="text-muted-foreground text-sm">Nenhuma regra cadastrada ainda.</p>
          )}
          {config.regrasChatbot.map((regra) => (
            <div key={regra.id} className="flex items-center justify-between gap-2 rounded-md border p-2 text-sm">
              <div className="min-w-0">
                <span className="font-medium">{regra.palavraChave || "(padrão)"}</span>{" "}
                <span className="text-muted-foreground">→ {regra.resposta}</span>
              </div>
              <Button variant="ghost" size="icon" onClick={() => excluir(regra.id)}>
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          ))}
          <div className="mt-1 flex flex-wrap items-end gap-2">
            <div className="grid w-40 gap-1">
              <label className="text-xs font-medium">Palavra-chave</label>
              <Input
                placeholder="ex.: orçamento"
                value={palavraChave}
                onChange={(e) => setPalavraChave(e.target.value)}
              />
            </div>
            <div className="grid flex-1 gap-1">
              <label className="text-xs font-medium">Resposta</label>
              <Input
                placeholder="Texto que o chatbot responde"
                value={resposta}
                onChange={(e) => setResposta(e.target.value)}
              />
            </div>
            <Button type="button" disabled={adicionarRegra.isPending || !resposta.trim()} onClick={adicionar}>
              <Plus className="size-4" />
              Adicionar
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function AutomacoesCard({ config }: { config: ConfiguracaoWhatsAppDetalhe }) {
  const atualizar = useAtualizarConfiguracaoWhatsApp();

  const form = useForm<
    Pick<
      ConfiguracaoWhatsAppInput,
      | "automacaoOrcamentoEnviadoAtiva"
      | "automacaoOrcamentoEnviadoTexto"
      | "automacaoOrcamentoAprovadoAtiva"
      | "automacaoOrcamentoAprovadoTexto"
      | "automacaoOpConcluidaAtiva"
      | "automacaoOpConcluidaTexto"
    >
  >({
    values: {
      automacaoOrcamentoEnviadoAtiva: config.automacaoOrcamentoEnviadoAtiva,
      automacaoOrcamentoEnviadoTexto: config.automacaoOrcamentoEnviadoTexto ?? "",
      automacaoOrcamentoAprovadoAtiva: config.automacaoOrcamentoAprovadoAtiva,
      automacaoOrcamentoAprovadoTexto: config.automacaoOrcamentoAprovadoTexto ?? "",
      automacaoOpConcluidaAtiva: config.automacaoOpConcluidaAtiva,
      automacaoOpConcluidaTexto: config.automacaoOpConcluidaTexto ?? "",
    },
  });

  async function salvar(values: Record<string, unknown>) {
    try {
      await atualizar.mutateAsync(values as ConfiguracaoWhatsAppInput);
      toast.success("Automações atualizadas");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Mensagens automáticas</CardTitle>
        <CardDescription>
          Variáveis disponíveis: {"{{cliente}}"}, {"{{numero}}"}, {"{{total}}"}, {"{{link}}"}.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(salvar)} className="grid gap-5">
            <div className="grid gap-2">
              <FormField
                control={form.control}
                name="automacaoOrcamentoEnviadoAtiva"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center gap-2 space-y-0">
                    <FormControl>
                      <Checkbox checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} />
                    </FormControl>
                    <FormLabel className="font-normal">Ao enviar o orçamento ao cliente</FormLabel>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="automacaoOrcamentoEnviadoTexto"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Textarea rows={2} placeholder="Olá {{cliente}}! Segue seu orçamento #{{numero}}: {{link}}" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid gap-2">
              <FormField
                control={form.control}
                name="automacaoOrcamentoAprovadoAtiva"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center gap-2 space-y-0">
                    <FormControl>
                      <Checkbox checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} />
                    </FormControl>
                    <FormLabel className="font-normal">Quando o cliente aprova o orçamento</FormLabel>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="automacaoOrcamentoAprovadoTexto"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Textarea rows={2} placeholder="Obrigado, {{cliente}}! Orçamento #{{numero}} aprovado." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid gap-2">
              <FormField
                control={form.control}
                name="automacaoOpConcluidaAtiva"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center gap-2 space-y-0">
                    <FormControl>
                      <Checkbox checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} />
                    </FormControl>
                    <FormLabel className="font-normal">Quando a ordem de produção é concluída</FormLabel>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="automacaoOpConcluidaTexto"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Textarea
                        rows={2}
                        placeholder="Seu pedido #{{numero}} está pronto, {{cliente}}! Acompanhe: {{link}}"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div>
              <Button type="submit" disabled={atualizar.isPending}>
                {atualizar.isPending ? "Salvando..." : "Salvar automações"}
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
