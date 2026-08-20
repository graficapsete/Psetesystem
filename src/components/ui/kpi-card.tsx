import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export type KpiTone = "blue" | "cyan" | "amber" | "emerald" | "violet" | "rose";

const TONE_CLASSES: Record<KpiTone, string> = {
  blue: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  cyan: "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400",
  amber: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  emerald: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  violet: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
  rose: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
};

/**
 * Card de métrica no estilo "selo colorido + pill" — ícone em círculo tintado
 * no canto superior esquerdo, etiqueta de categoria no canto direito, número
 * grande em negrito e legenda em caixa alta abaixo. Usado no Dashboard e nos
 * Relatórios Gerenciais para dar leitura rápida e escaneável às métricas.
 */
export function KpiCard({
  icon: Icon,
  tone,
  pill,
  title,
  value,
  href,
  children,
  className,
}: {
  icon: LucideIcon;
  tone: KpiTone;
  pill?: string;
  title: string;
  value: React.ReactNode;
  href?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  const conteudo = (
    <Card className={cn("gap-3 transition-shadow", href && "hover:shadow-md", className)}>
      <div className="flex items-start justify-between px-4">
        <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full", TONE_CLASSES[tone])}>
          <Icon className="size-4.5" />
        </span>
        {pill && (
          <span
            className={cn(
              "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase",
              TONE_CLASSES[tone],
            )}
          >
            {pill}
          </span>
        )}
      </div>
      <div className="px-4">
        <div className="text-2xl font-bold tracking-tight tabular-nums">{value}</div>
        <div className="text-muted-foreground mt-0.5 text-xs font-medium tracking-wide uppercase">{title}</div>
        {children && <div className="mt-2">{children}</div>}
      </div>
    </Card>
  );
  if (!href) return conteudo;
  return (
    <Link href={href} className="block">
      {conteudo}
    </Link>
  );
}
