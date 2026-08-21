"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Send, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import {
  useConversas,
  useConversa,
  useEnviarMensagem,
  useMarcarConversaLida,
  type ConversaListItem,
} from "@/hooks/use-whatsapp";
import { cn } from "@/lib/utils";

function formatarHora(iso: string): string {
  return new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

function nomeConversa(c: { cliente: { nome: string } | null; lead: { nome: string } | null; telefone: string | null }): string {
  return c.cliente?.nome ?? c.lead?.nome ?? c.telefone ?? "Sem telefone";
}

export function ConversasClient({ initialData }: { initialData: ConversaListItem[] }) {
  const { data: conversas = initialData } = useConversas();
  const [selecionadaId, setSelecionadaId] = useState<string | null>(initialData[0]?.id ?? null);

  return (
    <div className="grid gap-4">
      <div>
        <h1 className="text-2xl font-semibold">Conversas</h1>
        <p className="text-muted-foreground">Histórico de mensagens do WhatsApp, ligado a clientes e leads</p>
      </div>

      {conversas.length === 0 ? (
        <EmptyState
          icon={MessageCircle}
          title="Nenhuma conversa ainda"
          description="Conecte o WhatsApp em CRM > WhatsApp para começar a receber mensagens."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-[280px_1fr]">
          <div className="grid gap-1.5 md:max-h-[70vh] md:overflow-y-auto">
            {conversas.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelecionadaId(c.id)}
                className={cn(
                  "rounded-md border p-2.5 text-left text-sm transition-colors",
                  selecionadaId === c.id ? "border-primary bg-primary/5" : "hover:bg-muted/50",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium">{nomeConversa(c)}</span>
                  {c.naoLidas > 0 && (
                    <Badge variant="default" className="shrink-0 text-[10px]">
                      {c.naoLidas}
                    </Badge>
                  )}
                </div>
                <p className="text-muted-foreground truncate text-xs">
                  {c.mensagens[0]?.conteudo ?? "Sem mensagens"}
                </p>
              </button>
            ))}
          </div>

          {selecionadaId ? (
            <ConversaDetalhePanel conversaId={selecionadaId} />
          ) : (
            <p className="text-muted-foreground text-sm">Selecione uma conversa.</p>
          )}
        </div>
      )}
    </div>
  );
}

function ConversaDetalhePanel({ conversaId }: { conversaId: string }) {
  const { data: conversa } = useConversa(conversaId);
  const enviar = useEnviarMensagem(conversaId);
  const marcarLida = useMarcarConversaLida(conversaId);
  const [texto, setTexto] = useState("");

  useEffect(() => {
    if (conversa && conversa.naoLidas > 0) marcarLida.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversa?.id, conversa?.naoLidas]);

  async function enviarAgora() {
    if (!texto.trim()) return;
    try {
      await enviar.mutateAsync(texto.trim());
      setTexto("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao enviar mensagem");
    }
  }

  if (!conversa) return <p className="text-muted-foreground text-sm">Carregando...</p>;

  return (
    <div className="grid grid-rows-[auto_1fr_auto] gap-3 rounded-md border p-3 md:max-h-[70vh]">
      <div>
        <div className="font-medium">{nomeConversa(conversa)}</div>
        <div className="text-muted-foreground text-xs">{conversa.telefone}</div>
      </div>

      <div className="grid gap-2 overflow-y-auto">
        {conversa.mensagens.length === 0 && (
          <p className="text-muted-foreground text-sm">Nenhuma mensagem ainda.</p>
        )}
        {conversa.mensagens.map((m) => (
          <div
            key={m.id}
            className={cn(
              "max-w-[80%] rounded-lg px-3 py-2 text-sm",
              m.direcao === "SAIDA" ? "bg-primary text-primary-foreground ml-auto" : "bg-muted",
            )}
          >
            <p className="whitespace-pre-wrap break-words">{m.conteudo}</p>
            <p
              className={cn(
                "mt-1 text-[10px]",
                m.direcao === "SAIDA" ? "text-primary-foreground/70" : "text-muted-foreground",
              )}
            >
              {m.autorNome ? `${m.autorNome} · ` : ""}
              {formatarHora(m.enviadaEm)}
              {m.statusEnvio === "FALHA" && " · falhou"}
            </p>
          </div>
        ))}
      </div>

      <div className="flex gap-2">
        <Textarea
          rows={2}
          placeholder="Digite uma mensagem..."
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              enviarAgora();
            }
          }}
        />
        <Button disabled={enviar.isPending || !texto.trim()} onClick={enviarAgora}>
          <Send className="size-4" />
        </Button>
      </div>
    </div>
  );
}
