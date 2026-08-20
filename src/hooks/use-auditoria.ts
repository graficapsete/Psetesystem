"use client";

import { useQuery } from "@tanstack/react-query";

export interface AuditLogItem {
  id: string;
  usuarioNome: string;
  acao: string;
  entidade: string;
  entidadeId: string | null;
  descricao: string;
  criadoEm: string;
}

async function fetchJson<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
  const res = await fetch(input, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Erro inesperado");
  return data as T;
}

export function useAuditLog(filtros: { entidade?: string; busca?: string }) {
  const params = new URLSearchParams();
  if (filtros.entidade) params.set("entidade", filtros.entidade);
  if (filtros.busca) params.set("busca", filtros.busca);
  const query = params.toString();

  return useQuery({
    queryKey: ["auditoria", filtros.entidade ?? "", filtros.busca ?? ""],
    queryFn: () => fetchJson<AuditLogItem[]>(`/api/auditoria${query ? `?${query}` : ""}`),
  });
}
