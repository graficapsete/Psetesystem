import type { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

/**
 * Estado vazio padrão para listas/tabelas — usado tanto para "nenhum
 * registro cadastrado" quanto para "nenhum resultado para essa busca",
 * com uma ação opcional (ex.: CTA de criação) para não deixar o usuário
 * numa tela morta.
 */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon
  title: string
  description?: string
  action?: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed py-16 text-center",
        className,
      )}
    >
      <div className="bg-muted flex size-12 items-center justify-center rounded-full">
        <Icon className="text-muted-foreground size-6" />
      </div>
      <div>
        <p className="font-medium">{title}</p>
        {description && <p className="text-muted-foreground mt-1 max-w-sm text-sm">{description}</p>}
      </div>
      {action}
    </div>
  )
}
