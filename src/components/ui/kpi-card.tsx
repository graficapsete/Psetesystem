import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export type KpiTone = "blue" | "cyan" | "amber" | "emerald" | "violet" | "rose";

const TILE_CLASSES: Record<KpiTone, string> = {
  blue: "bg-blue-500",
  cyan: "bg-cyan-500",
  amber: "bg-amber-500",
  emerald: "bg-emerald-500",
  violet: "bg-violet-500",
  rose: "bg-rose-500",
};

/**
 * Card de métrica no estilo widget da Apple (Saúde, Tempo de Uso) — ícone
 * num bloco arredondado de cor sólida no canto, número grande em destaque
 * e legenda discreta abaixo. Usado no Dashboard e nos Relatórios Gerenciais
 * para leitura rápida e escaneável das métricas.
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
        <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-xl text-white shadow-sm", TILE_CLASSES[tone])}>
          <Icon className="size-4.5" />
        </span>
        {pill && (
          <span className="text-muted-foreground min-w-0 truncate pl-2 text-right text-[11px] font-medium tracking-wide">
            {pill}
          </span>
        )}
      </div>
      <div className="px-4">
        <div className="text-2xl font-bold tracking-tight tabular-nums">{value}</div>
        <div className="text-muted-foreground mt-0.5 text-[13px]">{title}</div>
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
