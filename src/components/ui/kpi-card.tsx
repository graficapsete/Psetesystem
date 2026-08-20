import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export type KpiTone = "blue" | "cyan" | "amber" | "emerald" | "violet" | "rose";

const SWATCH_CLASSES: Record<KpiTone, string> = {
  blue: "bg-blue-500",
  cyan: "bg-cyan-500",
  amber: "bg-amber-500",
  emerald: "bg-emerald-500",
  violet: "bg-violet-500",
  rose: "bg-rose-500",
};

const ICON_CLASSES: Record<KpiTone, string> = {
  blue: "text-blue-600 dark:text-blue-400",
  cyan: "text-cyan-600 dark:text-cyan-400",
  amber: "text-amber-600 dark:text-amber-400",
  emerald: "text-emerald-600 dark:text-emerald-400",
  violet: "text-violet-600 dark:text-violet-400",
  rose: "text-rose-600 dark:text-rose-400",
};

/**
 * Card de métrica no estilo "etiqueta de tinta Pantone" — um retalho de cor
 * sólida dobrado no canto superior (como uma cartela de amostra de cor),
 * número grande na fonte condensada de destaque e legenda em caixa alta.
 * Usado no Dashboard e nos Relatórios Gerenciais para leitura rápida.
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
    <Card className={cn("relative gap-2 overflow-hidden transition-shadow", href && "hover:shadow-md", className)}>
      <span className={cn("absolute top-0 right-0 h-8 w-8 rounded-bl-xl", SWATCH_CLASSES[tone])} aria-hidden="true" />
      <div className="flex items-start justify-between gap-2 pr-9 pl-4">
        <Icon className={cn("size-4.5 shrink-0", ICON_CLASSES[tone])} />
        {pill && (
          <span className="text-muted-foreground min-w-0 truncate text-right text-[10px] font-semibold tracking-wide uppercase">
            {pill}
          </span>
        )}
      </div>
      <div className="px-4">
        <div className="font-heading text-3xl leading-none font-bold tracking-tight tabular-nums">{value}</div>
        <div className="text-muted-foreground mt-1.5 text-xs font-medium tracking-wide uppercase">{title}</div>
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
