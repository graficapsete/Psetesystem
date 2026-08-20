import { cn } from "@/lib/utils";

/**
 * Mira de registro — a marca em cruz-e-círculo que impressoras usam para
 * alinhar as chapas de cada tinta (CMYK). É a assinatura visual do sistema:
 * aparece junto ao logotipo e como acento decorativo, nunca como decoração
 * repetida em toda a tela.
 */
export function RegistrationMark({ className, animar = false }: { className?: string; animar?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      className={cn(animar && "marca-registro", className)}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="6.5" />
      <path d="M12 1.5v5M12 17.5v5M1.5 12h5M17.5 12h5" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
    </svg>
  );
}
