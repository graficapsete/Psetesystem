"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * Selo do sistema no estilo "ícone de app" da Apple — retângulo arredondado
 * (squircle) com gradiente e um glifo simples ao centro. É a assinatura
 * visual do sistema: aparece junto ao logotipo na navegação e no login,
 * nunca como decoração repetida pela tela.
 */
export function AppIconMark({ className, animar = false }: { className?: string; animar?: boolean }) {
  const id = useId();
  return (
    <svg viewBox="0 0 40 40" className={cn(animar && "marca-materializar", className)} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#5AC8FA" />
          <stop offset="100%" stopColor="#0A66E0" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="40" height="40" rx="11" fill={`url(#${id})`} />
      <path
        d="M13 25.5 19 14l4.2 8.2L27 15.5"
        fill="none"
        stroke="white"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
