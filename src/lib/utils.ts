import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Formata um valor em centavos (Int) como moeda BRL, ex.: 150000 -> "R$ 1.500,00". */
export function formatCentavos(centavos: number): string {
  return (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
}

/** Formata um percentual armazenado como fração (0.3) como "30,0%". */
export function formatPercentual(fracao: number): string {
  return (fracao * 100).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + "%"
}
