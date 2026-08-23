"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  Send,
  MessageCircle,
  ChevronLeft,
  StickyNote,
  ChevronDown,
  Paperclip,
  FileText,
  Download,
  Image as ImageIcon,
  Kanban,
  Receipt,
  Users,
  Plus,
  UserPlus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarBadge } from "@/components/ui/avatar";
import { SearchInput } from "@/components/ui/search-input";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/ui/status-badge";
import { AppIconMark } from "@/components/ui/app-icon-mark";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  useConversas,
  useConversa,
  useEnviarMensagem,
  useEnviarMidia,
  useMarcarConversaLida,
  useAssumirConversa,
  useTransferirConversa,
  useAtendentes,
  useContextoConversa,
  useEnviarOrcamento,
  useVincularCliente,
  useClientesResumo,
  type ConversaListItem,
  type ConversaDetalhe,
  type TipoConversa,
  type MensagemItem,
} from "@/hooks/use-whatsapp";
import { cn, formatCentavos } from "@/lib/utils";

// Variedade de cor nos avatares de iniciais, reaproveitando a paleta categórica
// já definida no tema (--chart-1..5) em vez de introduzir cores novas.
const AVATAR_TONES = [
  "bg-chart-1/15 text-chart-1",
  "bg-chart-2/15 text-chart-2",
  "bg-chart-3/15 text-chart-3",
  "bg-chart-4/15 text-chart-4",
  "bg-chart-5/15 text-chart-5",
] as const;

function corAvatar(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return AVATAR_TONES[hash % AVATAR_TONES.length];
}

function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "?";
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
}

function formatarHora(iso: string): string {
  return new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

function formatarHoraCurta(iso: string): string {
  const data = new Date(iso);
  const hoje = new Date();
  if (data.toDateString() === hoje.toDateString()) {
    return data.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  }
  return data.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}

/**
 * Nome exibido da conversa. O nomeContato (pushName do WhatsApp) entra antes do telefone:
 * para quem escreve pela primeira vez e ainda não tem cadastro, é a única identificação
 * humana que existe — antes essas conversas apareciam como uma fileira de dígitos.
 */
function nomeConversa(c: {
  cliente: { nome: string } | null;
  lead: { nome: string } | null;
  nomeContato: string | null;
  telefone: string | null;
  tipo: TipoConversa;
}): string {
  const conhecido = c.cliente?.nome ?? c.lead?.nome ?? c.nomeContato;
  if (conhecido) return conhecido;
  if (c.tipo === "GRUPO") return "Grupo sem nome";
  return c.telefone ?? "Sem telefone";
}

type Filtro = "meus" | "espera" | "todos" | "grupos";

export function ConversasClient({
  initialData,
  meuFuncionarioId,
  souAdmin,
}: {
  initialData: ConversaListItem[];
  meuFuncionarioId: string | null;
  souAdmin: boolean;
}) {
  const { data: conversas = initialData } = useConversas();
  const [selecionadaId, setSelecionadaId] = useState<string | null>(initialData[0]?.id ?? null);
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("todos");

  const totalNaoLidas = conversas.reduce((soma, c) => soma + c.naoLidas, 0);
  // Grupo é uma conversa de natureza diferente (muita gente, nenhum cliente por trás) e
  // poluía a fila de atendimento — por isso fica numa aba própria e sai das outras contagens.
  const individuais = conversas.filter((c) => c.tipo === "INDIVIDUAL");
  const grupos = conversas.filter((c) => c.tipo === "GRUPO");
  const meusCount = individuais.filter((c) => c.atendidoPor?.id === meuFuncionarioId).length;
  const esperaCount = individuais.filter((c) => !c.atendidoPor).length;

  const conversasFiltradas = useMemo(() => {
    let lista = filtro === "grupos" ? conversas.filter((c) => c.tipo === "GRUPO") : conversas.filter((c) => c.tipo === "INDIVIDUAL");
    if (filtro === "meus") lista = lista.filter((c) => c.atendidoPor?.id === meuFuncionarioId);
    else if (filtro === "espera") lista = lista.filter((c) => !c.atendidoPor);

    const termo = busca.trim().toLowerCase();
    if (termo) {
      lista = lista.filter((c) => {
        const nome = nomeConversa(c).toLowerCase();
        const ultimaMsg = c.mensagens[0]?.conteudo?.toLowerCase() ?? "";
        return nome.includes(termo) || (c.telefone ?? "").toLowerCase().includes(termo) || ultimaMsg.includes(termo);
      });
    }
    return lista;
  }, [conversas, busca, filtro, meuFuncionarioId]);

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold">Conversas</h1>
          <p className="text-muted-foreground">Histórico de mensagens do WhatsApp, ligado a clientes e leads</p>
        </div>
        {totalNaoLidas > 0 && (
          <StatusBadge tone="info">
            {totalNaoLidas} não lida{totalNaoLidas > 1 ? "s" : ""}
          </StatusBadge>
        )}
      </div>

      {conversas.length === 0 ? (
        <EmptyState
          icon={MessageCircle}
          title="Nenhuma conversa ainda"
          description="Conecte o WhatsApp em CRM > WhatsApp para começar a receber mensagens."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-[320px_1fr] xl:grid-cols-[320px_1fr_280px]">
          <div
            className={cn(
              "flex flex-col gap-3 rounded-2xl border bg-popover p-3 md:max-h-[75vh]",
              selecionadaId && "hidden md:flex",
            )}
          >
            <SearchInput value={busca} onChange={setBusca} placeholder="Buscar por nome, telefone ou mensagem" />
            <div className="flex flex-wrap gap-1.5">
              <FiltroChip ativo={filtro === "meus"} onClick={() => setFiltro("meus")}>
                Meus · {meusCount}
              </FiltroChip>
              <FiltroChip ativo={filtro === "espera"} onClick={() => setFiltro("espera")}>
                Em espera · {esperaCount}
              </FiltroChip>
              <FiltroChip ativo={filtro === "todos"} onClick={() => setFiltro("todos")}>
                Todos · {individuais.length}
              </FiltroChip>
              {grupos.length > 0 && (
                <FiltroChip ativo={filtro === "grupos"} onClick={() => setFiltro("grupos")}>
                  Grupos · {grupos.length}
                </FiltroChip>
              )}
            </div>

            <div className="grid gap-1 overflow-y-auto">
              {conversasFiltradas.length === 0 ? (
                <p className="text-muted-foreground py-8 text-center text-sm">Nenhuma conversa encontrada.</p>
              ) : (
                conversasFiltradas.map((c) => (
                  <ConversaListItemButton
                    key={c.id}
                    conversa={c}
                    selecionada={selecionadaId === c.id}
                    onClick={() => setSelecionadaId(c.id)}
                  />
                ))
              )}
            </div>
          </div>

          <div className={cn(!selecionadaId && "hidden md:block")}>
            {selecionadaId ? (
              <ConversaDetalhePanel
                conversaId={selecionadaId}
                onVoltar={() => setSelecionadaId(null)}
                meuFuncionarioId={meuFuncionarioId}
                souAdmin={souAdmin}
              />
            ) : (
              <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 rounded-2xl border bg-popover p-8 text-center md:min-h-[75vh]">
                <AppIconMark className="size-12 opacity-50" />
                <div>
                  <p className="font-medium">Selecione uma conversa</p>
                  <p className="text-muted-foreground text-sm">Escolha um contato na lista para ver o histórico.</p>
                </div>
              </div>
            )}
          </div>

          {selecionadaId && (
            <div className="hidden xl:block">
              <ConversaContextoPanel conversaId={selecionadaId} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function FiltroChip({
  ativo,
  onClick,
  children,
}: {
  ativo: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-full px-2.5 py-1 text-xs font-medium transition-colors",
        ativo ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/70",
      )}
    >
      {children}
    </button>
  );
}

function BadgeAtendente({ atendidoPor }: { atendidoPor: { id: string; nome: string } | null }) {
  if (!atendidoPor) {
    return (
      <span className="bg-muted text-muted-foreground inline-flex w-fit shrink-0 items-center rounded-full px-1.5 py-0.5 text-[10px] font-medium">
        Em espera
      </span>
    );
  }
  return (
    <span
      className={cn(
        "inline-flex w-fit shrink-0 items-center rounded-full px-1.5 py-0.5 text-[10px] font-medium",
        corAvatar(atendidoPor.id),
      )}
    >
      {atendidoPor.nome}
    </span>
  );
}

function ConversaListItemButton({
  conversa,
  selecionada,
  onClick,
}: {
  conversa: ConversaListItem;
  selecionada: boolean;
  onClick: () => void;
}) {
  const nome = nomeConversa(conversa);
  const ultimaMsg = conversa.mensagens[0];

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex min-w-0 items-start gap-2.5 rounded-xl p-2.5 text-left transition-colors",
        selecionada ? "bg-primary/10" : "hover:bg-muted/60",
      )}
    >
      <Avatar>
        <AvatarFallback className={corAvatar(conversa.id)}>{iniciais(nome)}</AvatarFallback>
        <AvatarBadge className="bg-emerald-500" />
      </Avatar>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-sm font-medium">{nome}</span>
          <span className="text-muted-foreground shrink-0 text-[11px]">{formatarHoraCurta(conversa.atualizadaEm)}</span>
        </div>
        <div className="mt-0.5 flex items-center gap-1.5">
          {conversa.tipo === "GRUPO" ? (
            <Badge variant="outline" className="h-4.5 shrink-0 gap-1 rounded-full px-1.5 text-[10px]">
              <Users className="size-2.5" />
              Grupo
            </Badge>
          ) : (
            <BadgeAtendente atendidoPor={conversa.atendidoPor} />
          )}
          {conversa.naoLidas > 0 && (
            <Badge className="ml-auto h-4.5 shrink-0 rounded-full px-1.5 text-[10px]">{conversa.naoLidas}</Badge>
          )}
        </div>
        <p className="text-muted-foreground mt-0.5 truncate text-xs">
          {/* Nota interna precisa se anunciar como tal: aparecia só como "Você: ..." e dava
              pra confundir com algo que o cliente recebeu. */}
          {ultimaMsg
            ? `${ultimaMsg.interna ? "Nota: " : ultimaMsg.direcao === "SAIDA" ? "Você: " : ""}${ultimaMsg.conteudo}`
            : "Sem mensagens"}
        </p>
      </div>
    </button>
  );
}

function CabecalhoAtendimento({
  conversa,
  meuFuncionarioId,
  souAdmin,
}: {
  conversa: ConversaDetalhe;
  meuFuncionarioId: string | null;
  souAdmin: boolean;
}) {
  const assumir = useAssumirConversa(conversa.id);
  const transferir = useTransferirConversa(conversa.id);
  const { data: atendentes = [] } = useAtendentes();

  const souODono = conversa.atendidoPor?.id === meuFuncionarioId;
  const podeTransferir = souAdmin || souODono;

  async function handleAssumir() {
    try {
      await assumir.mutateAsync();
      toast.success("Conversa assumida");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao assumir conversa");
    }
  }

  async function handleTransferir(funcionarioId: string | null) {
    try {
      await transferir.mutateAsync(funcionarioId);
      toast.success(funcionarioId ? "Conversa transferida" : "Conversa devolvida para a fila");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao transferir conversa");
    }
  }

  if (!conversa.atendidoPor) {
    return (
      <Button type="button" size="sm" disabled={assumir.isPending} onClick={handleAssumir}>
        {assumir.isPending ? "Assumindo..." : "Assumir"}
      </Button>
    );
  }

  if (!podeTransferir) {
    return <span className="text-muted-foreground text-xs">Atendido por {conversa.atendidoPor.nome}</span>;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="outline" size="sm" disabled={transferir.isPending}>
          {souODono ? "Atendido por você" : `Atendido por ${conversa.atendidoPor.nome}`}
          <ChevronDown className="size-3.5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {atendentes
          .filter((a) => a.id !== conversa.atendidoPor?.id)
          .map((a) => (
            <DropdownMenuItem key={a.id} onClick={() => handleTransferir(a.id)}>
              Transferir para {a.nome}
            </DropdownMenuItem>
          ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => handleTransferir(null)}>Devolver para a fila</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function formatarTamanho(bytes: number | null): string {
  if (bytes == null) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function ConteudoMidia({ conversaId, mensagem }: { conversaId: string; mensagem: MensagemItem }) {
  const url = `/api/crm/conversas/${conversaId}/midia/${mensagem.id}`;
  if (mensagem.midiaTipo === "IMAGEM") {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- imagem servida sob autenticação, sem otimização aplicável
      <img src={url} alt={mensagem.midiaNomeArquivo ?? "Imagem"} className="mb-1.5 max-h-64 w-full rounded-lg object-cover" />
    );
  }
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="mb-1.5 flex items-center gap-2 rounded-lg bg-black/5 px-2.5 py-2 dark:bg-white/5"
    >
      <FileText className="size-4 shrink-0" />
      <span className="min-w-0 flex-1 truncate text-xs font-medium">{mensagem.midiaNomeArquivo}</span>
      <span className="shrink-0 text-[10px] opacity-70">{formatarTamanho(mensagem.midiaTamanhoBytes)}</span>
      <Download className="size-3.5 shrink-0" />
    </a>
  );
}

function ConversaDetalhePanel({
  conversaId,
  onVoltar,
  meuFuncionarioId,
  souAdmin,
}: {
  conversaId: string;
  onVoltar: () => void;
  meuFuncionarioId: string | null;
  souAdmin: boolean;
}) {
  const { data: conversa } = useConversa(conversaId);
  const enviar = useEnviarMensagem(conversaId);
  const enviarMidia = useEnviarMidia(conversaId);
  const marcarLida = useMarcarConversaLida(conversaId);
  const [texto, setTexto] = useState("");
  const [notaInterna, setNotaInterna] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleAnexar(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      await enviarMidia.mutateAsync({ file });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao enviar arquivo");
    }
  }

  useEffect(() => {
    if (conversa && conversa.naoLidas > 0) marcarLida.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversa?.id, conversa?.naoLidas]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [conversa?.mensagens.length]);

  async function enviarAgora() {
    if (!texto.trim()) return;
    try {
      await enviar.mutateAsync({ texto: texto.trim(), interna: notaInterna });
      setTexto("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao enviar mensagem");
    }
  }

  if (!conversa) {
    return (
      <div className="grid min-h-[50vh] place-items-center rounded-2xl border bg-popover p-8 md:min-h-[75vh]">
        <p className="text-muted-foreground text-sm">Carregando conversa...</p>
      </div>
    );
  }

  const nome = nomeConversa(conversa);
  const vinculo = conversa.cliente ? "Cliente" : conversa.lead ? "Lead" : null;

  return (
    <div className="grid grid-rows-[auto_1fr_auto] gap-3 rounded-2xl border bg-popover p-3 md:max-h-[75vh]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <Button type="button" variant="ghost" size="icon" className="-ml-1 md:hidden" onClick={onVoltar}>
            <ChevronLeft className="size-4" />
          </Button>
          <Avatar>
            <AvatarFallback className={corAvatar(conversa.id)}>{iniciais(nome)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="truncate font-medium">{nome}</span>
              {vinculo && (
                <Badge variant="outline" className="text-[10px]">
                  {vinculo}
                </Badge>
              )}
              <span className="text-muted-foreground text-[10px]">#{conversa.id.slice(-6).toUpperCase()}</span>
            </div>
            <div className="text-muted-foreground text-xs">{conversa.telefone}</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {/* Sem cliente vinculado não há como gerar orçamento — clienteId é obrigatório. */}
          {conversa.tipo === "INDIVIDUAL" && !conversa.cliente && <VincularClienteDialog conversa={conversa} />}
          <CabecalhoAtendimento conversa={conversa} meuFuncionarioId={meuFuncionarioId} souAdmin={souAdmin} />
        </div>
      </div>

      <div ref={scrollRef} className="grid gap-2 overflow-y-auto px-1">
        {conversa.mensagens.length === 0 && (
          <p className="text-muted-foreground py-8 text-center text-sm">Nenhuma mensagem ainda.</p>
        )}
        {conversa.mensagens.map((m) =>
          m.interna ? (
            <div key={m.id} className="flex items-start gap-2 rounded-xl bg-amber-500/10 px-3.5 py-2 text-sm">
              <StickyNote className="mt-0.5 size-3.5 shrink-0 text-amber-600" />
              <div className="min-w-0">
                <p className="whitespace-pre-wrap break-words text-amber-900 dark:text-amber-400">{m.conteudo}</p>
                <p className="mt-1 text-[10px] text-amber-700/70 dark:text-amber-400/70">
                  Nota interna {m.autorNome ? `· ${m.autorNome} ` : ""}· {formatarHora(m.enviadaEm)}
                </p>
              </div>
            </div>
          ) : (
            <div
              key={m.id}
              className={cn(
                "max-w-[80%] rounded-2xl px-3.5 py-2 text-sm",
                m.direcao === "SAIDA"
                  ? "bg-primary text-primary-foreground ml-auto rounded-br-md"
                  : "bg-muted rounded-bl-md",
              )}
            >
              {m.midiaUrl && <ConteudoMidia conversaId={conversaId} mensagem={m} />}
              {m.conteudo && <p className="whitespace-pre-wrap break-words">{m.conteudo}</p>}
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
          ),
        )}
      </div>

      <div className="grid gap-1.5 border-t pt-3">
        <div className="flex gap-2">
          <input ref={fileInputRef} type="file" className="hidden" onChange={handleAnexar} />
          <Button
            type="button"
            variant="outline"
            size="icon"
            disabled={enviarMidia.isPending}
            onClick={() => fileInputRef.current?.click()}
          >
            <Paperclip className="size-4" />
          </Button>
          <Textarea
            rows={1}
            placeholder={notaInterna ? "Escreva uma nota interna (não visível ao cliente)..." : "Digite uma mensagem..."}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            className={cn("min-h-9 resize-none", notaInterna && "border-amber-500/50 bg-amber-500/5")}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                enviarAgora();
              }
            }}
          />
          <Button
            size="icon"
            variant={notaInterna ? "outline" : "default"}
            className={notaInterna ? "border-amber-500/50 text-amber-600 hover:bg-amber-500/10" : undefined}
            disabled={enviar.isPending || !texto.trim()}
            onClick={enviarAgora}
          >
            {notaInterna ? <StickyNote className="size-4" /> : <Send className="size-4" />}
          </Button>
        </div>
        <button
          type="button"
          onClick={() => setNotaInterna((v) => !v)}
          className={cn(
            "flex w-fit items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium transition-colors",
            notaInterna ? "bg-amber-500/15 text-amber-700 dark:text-amber-400" : "text-muted-foreground hover:bg-muted",
          )}
        >
          <StickyNote className="size-3" />
          Nota interna {notaInterna ? "ativa" : ""}
        </button>
      </div>
    </div>
  );
}

function SecaoContexto({
  titulo,
  icon: Icon,
  count,
  vazio,
  children,
}: {
  titulo: string;
  icon: typeof ImageIcon;
  count: number;
  vazio?: string;
  children: React.ReactNode;
}) {
  return (
    <Collapsible defaultOpen={count > 0}>
      <CollapsibleTrigger className="hover:bg-muted/60 flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-sm font-medium">
        <span className="flex items-center gap-1.5">
          <Icon className="size-3.5" />
          {titulo}
        </span>
        <span className="text-muted-foreground text-xs">{count}</span>
      </CollapsibleTrigger>
      <CollapsibleContent className="grid gap-1 px-2 pt-1 pb-2">
        {count === 0 ? <p className="text-muted-foreground text-xs">{vazio ?? "Nada por aqui ainda."}</p> : children}
      </CollapsibleContent>
    </Collapsible>
  );
}

/** Painel lateral de contexto do contato — orçamentos e oportunidades vinculados, só em telas largas (xl:). */
/**
 * Liga o contato a um cliente. Duas vias porque são as duas situações reais do atendimento:
 * quem escreve já é cliente (busca e vincula) ou é gente nova (cadastra na hora).
 *
 * Cadastrar exige CPF/CNPJ: `documento` é obrigatório e único por empresa, então não dá pra
 * criar cliente só com o que o WhatsApp oferece. Nome e telefone já vêm preenchidos.
 */
function VincularClienteDialog({ conversa }: { conversa: ConversaDetalhe }) {
  const [aberto, setAberto] = useState(false);
  const [modo, setModo] = useState<"buscar" | "novo">("buscar");
  const [busca, setBusca] = useState("");
  const [novo, setNovo] = useState({ nome: "", documento: "", tipoPessoa: "FISICA" as "FISICA" | "JURIDICA" });
  const { data: clientes = [] } = useClientesResumo(aberto);
  const vincular = useVincularCliente(conversa.id);

  useEffect(() => {
    if (aberto) setNovo((n) => ({ ...n, nome: n.nome || (conversa.nomeContato ?? "") }));
  }, [aberto, conversa.nomeContato]);

  const encontrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    const lista = termo ? clientes.filter((c) => c.nome.toLowerCase().includes(termo)) : clientes;
    return lista.slice(0, 8);
  }, [clientes, busca]);

  async function vincularExistente(clienteId: string) {
    try {
      await vincular.mutateAsync({ clienteId });
      toast.success("Contato vinculado ao cliente");
      setAberto(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  async function cadastrarEVincular() {
    try {
      await vincular.mutateAsync({
        novoCliente: {
          tipoPessoa: novo.tipoPessoa,
          nome: novo.nome.trim(),
          documento: novo.documento.replace(/\D/g, ""),
          celular: conversa.telefone ?? "",
        },
      });
      toast.success("Cliente cadastrado e vinculado");
      setAberto(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          <UserPlus className="size-3.5" />
          Vincular cliente
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Vincular a um cliente</DialogTitle>
          <DialogDescription>
            Necessário para gerar orçamento a partir desta conversa.
          </DialogDescription>
        </DialogHeader>

        <div className="flex gap-1.5">
          <FiltroChip ativo={modo === "buscar"} onClick={() => setModo("buscar")}>
            Cliente existente
          </FiltroChip>
          <FiltroChip ativo={modo === "novo"} onClick={() => setModo("novo")}>
            Cadastrar novo
          </FiltroChip>
        </div>

        {modo === "buscar" ? (
          <div className="grid gap-2">
            <SearchInput value={busca} onChange={setBusca} placeholder="Buscar cliente pelo nome" />
            <div className="grid max-h-64 gap-1 overflow-y-auto">
              {encontrados.length === 0 ? (
                <p className="text-muted-foreground py-4 text-center text-sm">Nenhum cliente encontrado.</p>
              ) : (
                encontrados.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    disabled={vincular.isPending}
                    onClick={() => vincularExistente(c.id)}
                    className="hover:bg-muted rounded-lg px-2 py-1.5 text-left text-sm"
                  >
                    {c.nome}
                  </button>
                ))
              )}
            </div>
          </div>
        ) : (
          <div className="grid gap-3">
            <div className="grid gap-1.5">
              <label className="text-sm font-medium">Nome</label>
              <Input value={novo.nome} onChange={(e) => setNovo({ ...novo, nome: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <label className="text-sm font-medium">Tipo</label>
                <select
                  value={novo.tipoPessoa}
                  onChange={(e) => setNovo({ ...novo, tipoPessoa: e.target.value as "FISICA" | "JURIDICA" })}
                  className="border-input bg-background h-9 rounded-md border px-3 text-sm"
                >
                  <option value="FISICA">Pessoa física</option>
                  <option value="JURIDICA">Pessoa jurídica</option>
                </select>
              </div>
              <div className="grid gap-1.5">
                <label className="text-sm font-medium">{novo.tipoPessoa === "FISICA" ? "CPF" : "CNPJ"}</label>
                <Input
                  value={novo.documento}
                  onChange={(e) => setNovo({ ...novo, documento: e.target.value })}
                  placeholder="Só números"
                />
              </div>
            </div>
            <p className="text-muted-foreground text-xs">
              O telefone <span className="font-medium">{conversa.telefone}</span> é salvo como celular do cliente.
            </p>
            <Button
              type="button"
              disabled={vincular.isPending || novo.nome.trim().length === 0 || novo.documento.replace(/\D/g, "").length < 11}
              onClick={cadastrarEVincular}
              className="w-fit"
            >
              {vincular.isPending ? "Salvando..." : "Cadastrar e vincular"}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Rótulo e cor do status do orçamento no painel — mesmo vocabulário da tela de Orçamentos. */
const ROTULO_STATUS_ORCAMENTO: Record<string, string> = {
  RASCUNHO: "Rascunho",
  ENVIADO: "Enviado",
  APROVADO: "Aprovado",
  REJEITADO: "Recusado",
  EXPIRADO: "Expirado",
  CONVERTIDO: "Convertido",
};

const TOM_STATUS_ORCAMENTO: Record<string, "neutral" | "info" | "success" | "danger" | "warning"> = {
  RASCUNHO: "neutral",
  ENVIADO: "info",
  APROVADO: "success",
  REJEITADO: "danger",
  EXPIRADO: "warning",
  CONVERTIDO: "success",
};

function ConversaContextoPanel({ conversaId }: { conversaId: string }) {
  const { data: conversa } = useConversa(conversaId);
  const { data: contexto } = useContextoConversa(conversaId);
  const enviarOrcamento = useEnviarOrcamento(conversaId);

  async function enviarLinkDoOrcamento(orcamentoId: string, numero: number) {
    try {
      await enviarOrcamento.mutateAsync(orcamentoId);
      toast.success(`Link do orçamento #${numero} enviado na conversa`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  if (!conversa) return null;
  const nome = nomeConversa(conversa);
  const clienteId = conversa.cliente?.id;

  return (
    <div className="grid gap-3 rounded-2xl border bg-popover p-3 md:max-h-[75vh] md:overflow-y-auto">
      <div className="flex flex-col items-center gap-2 border-b pb-3 text-center">
        <Avatar size="lg">
          <AvatarFallback className={corAvatar(conversa.id)}>{iniciais(nome)}</AvatarFallback>
        </Avatar>
        <div>
          <p className="font-medium">{nome}</p>
          <p className="text-muted-foreground text-xs">{conversa.telefone}</p>
        </div>
      </div>

      {!contexto ? (
        <p className="text-muted-foreground text-sm">Carregando...</p>
      ) : (
        <div className="grid gap-1">
          <SecaoContexto titulo="Mídias e arquivos" icon={ImageIcon} count={contexto.totalMidias}>
            <p className="text-muted-foreground text-xs">Veja as imagens e arquivos direto na conversa.</p>
          </SecaoContexto>

          <SecaoContexto
            titulo="Funil de vendas"
            icon={Kanban}
            count={contexto.oportunidades.length}
            vazio="Nenhuma oportunidade vinculada ainda."
          >
            {contexto.oportunidades.map((o) => (
              <Link
                key={o.id}
                href="/crm/pipeline"
                className="hover:bg-muted flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs"
              >
                <span className="truncate">{o.titulo}</span>
                {o.valorEstimadoCentavos != null && (
                  <span className="text-muted-foreground shrink-0">{formatCentavos(o.valorEstimadoCentavos)}</span>
                )}
              </Link>
            ))}
          </SecaoContexto>

          <SecaoContexto
            titulo="Orçamentos"
            icon={Receipt}
            count={contexto.orcamentos.length}
            vazio={
              contexto.temCliente ? "Nenhum orçamento ainda." : "Vincule este contato a um cliente para ver orçamentos."
            }
          >
            {contexto.orcamentos.map((o) => (
              <div key={o.id} className="hover:bg-muted grid gap-1 rounded-lg px-2 py-1.5">
                <Link href={`/orcamentos/${o.id}`} className="flex items-center justify-between gap-2 text-xs">
                  <span className="flex items-center gap-1.5">
                    <span>#{o.numero}</span>
                    {/* O status já vinha da API e simplesmente não era exibido. */}
                    <StatusBadge tone={TOM_STATUS_ORCAMENTO[o.status] ?? "neutral"}>
                      {ROTULO_STATUS_ORCAMENTO[o.status] ?? o.status}
                    </StatusBadge>
                  </span>
                  <span className="text-muted-foreground shrink-0">{formatCentavos(o.totalCentavos)}</span>
                </Link>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-6 w-fit px-1.5 text-[11px]"
                  disabled={enviarOrcamento.isPending}
                  onClick={() => enviarLinkDoOrcamento(o.id, o.numero)}
                >
                  <Send className="size-3" />
                  Enviar link no chat
                </Button>
              </div>
            ))}

            {contexto.temCliente && (
              <Button type="button" variant="outline" size="sm" className="mt-1 h-7 w-full text-xs" asChild>
                <Link href={`/orcamentos/novo?clienteId=${clienteId}&conversaId=${conversa.id}`}>
                  <Plus className="size-3" />
                  Novo orçamento para este cliente
                </Link>
              </Button>
            )}
          </SecaoContexto>
        </div>
      )}
    </div>
  );
}
