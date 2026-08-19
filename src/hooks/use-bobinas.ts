"use client";

import { useQuery } from "@tanstack/react-query";

export interface MaterialBobina {
  id: string;
  nome: string;
  unidadeMedida: string;
  larguraBobinaMetros: number;
}

export interface ItemParaNesting {
  id: string;
  descricao: string;
  quantidade: number;
  largura: number | null;
  altura: number | null;
  areaM2: number | null;
  produtoTemplate: { nome: string } | null;
}

export interface OrdemParaNesting {
  id: string;
  numero: number;
  prioridade: string;
  orcamento: {
    cliente: { nome: string };
    itens: ItemParaNesting[];
  };
  arquivos: { id: string }[];
}

export interface OrdensPorMaterialResponse {
  insumo: MaterialBobina;
  ordens: OrdemParaNesting[];
}

async function fetchJson<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
  const res = await fetch(input, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Erro inesperado");
  return data as T;
}

export function useMateriaisComBobina() {
  return useQuery({
    queryKey: ["bobinas-materiais"],
    queryFn: () => fetchJson<MaterialBobina[]>("/api/pcp/bobinas/materiais"),
  });
}

export function useOrdensPorMaterial(insumoId: string | null) {
  return useQuery({
    queryKey: ["bobinas-ordens", insumoId],
    queryFn: () => fetchJson<OrdensPorMaterialResponse>(`/api/pcp/bobinas/ordens?insumoId=${insumoId}`),
    enabled: !!insumoId,
  });
}
