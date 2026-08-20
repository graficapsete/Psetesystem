"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { EntregaInput } from "@/lib/validators/entrega.schema";

export interface EntregaItem {
  id: string;
  status: string;
  responsavel: string | null;
  endereco: string | null;
  dataPrevista: string | null;
  dataSaida: string | null;
  dataEntrega: string | null;
  observacoes: string | null;
  criadoEm: string;
  ordemProducao: {
    id: string;
    numero: number;
    orcamento: {
      numero: number;
      cliente: { nome: string };
      logistica: string | null;
      enderecoEntrega: {
        logradouro: string;
        numero: string | null;
        bairro: string | null;
        cidade: string;
        uf: string;
      } | null;
    };
  };
}

export interface OrdemDisponivel {
  id: string;
  numero: number;
  orcamento: { numero: number; cliente: { nome: string } };
}

async function fetchJson<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
  const res = await fetch(input, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Erro inesperado");
  return data as T;
}

export function useEntregas() {
  return useQuery({ queryKey: ["entregas"], queryFn: () => fetchJson<EntregaItem[]>("/api/entregas") });
}

export function useOrdensSemEntrega() {
  return useQuery({
    queryKey: ["entregas", "ordens-disponiveis"],
    queryFn: () => fetchJson<OrdemDisponivel[]>("/api/entregas/ordens-disponiveis"),
  });
}

export function useCriarEntrega() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: EntregaInput) =>
      fetchJson<EntregaItem>("/api/entregas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["entregas"] });
    },
  });
}

export function useAtualizarStatusEntrega() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      fetchJson<EntregaItem>(`/api/entregas/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["entregas"] }),
  });
}

export function useExcluirEntrega() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => fetchJson<{ ok: true }>(`/api/entregas/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["entregas"] }),
  });
}
