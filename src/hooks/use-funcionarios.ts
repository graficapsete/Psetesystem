"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { FuncionarioInput } from "@/lib/validators/funcionario.schema";

export interface FuncionarioListItem {
  id: string;
  nome: string;
  cargo: string | null;
  telefone: string | null;
  email: string | null;
  ativo: boolean;
  percentualComissao: number | null;
  usuario: { email: string } | null;
}

async function fetchJson<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
  const res = await fetch(input, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error ?? "Erro inesperado");
  }
  return data as T;
}

export function useFuncionarios() {
  return useQuery({
    queryKey: ["funcionarios"],
    queryFn: () => fetchJson<FuncionarioListItem[]>("/api/funcionarios"),
  });
}

export function useCreateFuncionario() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: FuncionarioInput) =>
      fetchJson<FuncionarioListItem>("/api/funcionarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["funcionarios"] }),
  });
}

export function useToggleFuncionarioAtivo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ativo }: { id: string; ativo: boolean }) =>
      fetchJson<FuncionarioListItem>(`/api/funcionarios/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ativo }),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["funcionarios"] }),
  });
}
