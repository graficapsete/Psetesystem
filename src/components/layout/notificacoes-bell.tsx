"use client";

import Link from "next/link";
import { useState } from "react";
import { Bell, ArrowUpCircle, ArrowDownCircle, Kanban, FileText, Boxes } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAlertas, type AlertaItem } from "@/hooks/use-notificacoes";
import { cn } from "@/lib/utils";

const ICONE_POR_TIPO: Record<string, React.ComponentType<{ className?: string }>> = {
  CONTA_ATRASADA: ArrowUpCircle,
  CONTA_VENCENDO: ArrowDownCircle,
  OS_ATRASADA: Kanban,
  ORCAMENTO_PARADO: FileText,
  ESTOQUE_BAIXO: Boxes,
};

function AlertaRow({ alerta, onNavigate }: { alerta: AlertaItem; onNavigate: () => void }) {
  const Icon = ICONE_POR_TIPO[alerta.tipo] ?? Bell;
  return (
    <Link
      href={alerta.href}
      onClick={onNavigate}
      className="hover:bg-muted flex items-start gap-3 rounded-lg px-3 py-2.5 text-sm"
    >
      <span
        className={cn(
          "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full",
          alerta.tone === "danger" ? "bg-destructive/10 text-destructive" : "bg-amber-500/10 text-amber-600 dark:text-amber-400",
        )}
      >
        <Icon className="size-3.5" />
      </span>
      <span className="min-w-0">
        <span className="block font-medium">{alerta.titulo}</span>
        <span className="text-muted-foreground block truncate">{alerta.descricao}</span>
      </span>
    </Link>
  );
}

export function NotificacoesBell() {
  const { data: alertas = [] } = useAlertas();
  const [open, setOpen] = useState(false);
  const criticos = alertas.filter((a) => a.tone === "danger").length;

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" title="Notificações">
          <Bell className="size-4" />
          {alertas.length > 0 && (
            <span
              className={cn(
                "absolute top-1 right-1 flex size-4 items-center justify-center rounded-full text-[10px] font-semibold text-white",
                criticos > 0 ? "bg-destructive" : "bg-amber-500",
              )}
            >
              {alertas.length > 9 ? "9+" : alertas.length}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-96 p-1">
        <DropdownMenuLabel>Notificações</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {alertas.length === 0 ? (
          <p className="text-muted-foreground px-3 py-6 text-center text-sm">Tudo em dia — nenhum alerta agora.</p>
        ) : (
          <div className="grid max-h-96 gap-0.5 overflow-y-auto">
            {alertas.map((alerta) => (
              <AlertaRow key={alerta.id} alerta={alerta} onNavigate={() => setOpen(false)} />
            ))}
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
