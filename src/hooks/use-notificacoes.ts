"use client";

import { useQuery } from "@tanstack/react-query";

export interface AlertaItem {
  id: string;
  tipo: string;
  tone: "danger" | "warning";
  titulo: string;
  descricao: string;
  href: string;
  quando: string;
}

async function fetchJson<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
  const res = await fetch(input, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Erro inesperado");
  return data as T;
}

export function useAlertas() {
  return useQuery({
    queryKey: ["notificacoes"],
    queryFn: () => fetchJson<AlertaItem[]>("/api/notificacoes"),
    refetchInterval: 60_000,
  });
}
