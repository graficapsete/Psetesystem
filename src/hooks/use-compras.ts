"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CompraInput } from "@/lib/validators/compras.schema";

export interface CompraListItem {
  id: string;
  numero: number;
  status: string;
  valorTotalCentavos: number;
  criadoEm: string;
  fornecedor: { nome: string };
  itens: { id: string }[];
}

async function fetchJson<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
  const res = await fetch(input, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Erro inesperado");
  return data as T;
}

export function useCompras() {
  return useQuery({ queryKey: ["compras"], queryFn: () => fetchJson<CompraListItem[]>("/api/compras") });
}

export function useCreateCompra() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CompraInput) =>
      fetchJson<CompraListItem>("/api/compras", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["compras"] }),
  });
}

export function useReceberCompra() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => fetchJson(`/api/compras/${id}/receber`, { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["compras"] });
      qc.invalidateQueries({ queryKey: ["insumos"] });
      qc.invalidateQueries({ queryKey: ["contas-pagar"] });
    },
  });
}
