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

/** Formata minutos como "1h 30min" ou "45min". */
export function formatMinutos(totalMinutos: number): string {
  const minutos = Math.round(totalMinutos)
  const horas = Math.floor(minutos / 60)
  const resto = minutos % 60
  if (horas === 0) return `${resto}min`
  if (resto === 0) return `${horas}h`
  return `${horas}h ${resto}min`
}

/** Normaliza um telefone BR para só dígitos com DDI 55 — ex.: "(71) 99999-9999" -> "5571999999999". Retorna "" se não sobrar nenhum dígito. */
export function normalizarTelefoneBR(telefone: string): string {
  const digitos = telefone.replace(/\D/g, "")
  if (!digitos) return ""
  return digitos.startsWith("55") ? digitos : `55${digitos}`
}

/** Formata um tamanho em bytes como "1.2 MB". */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const unidades = ["KB", "MB", "GB"]
  let valor = bytes / 1024
  let i = 0
  while (valor >= 1024 && i < unidades.length - 1) {
    valor /= 1024
    i++
  }
  return `${valor.toFixed(1)} ${unidades[i]}`
}
