"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { EmpresaInput } from "@/lib/validators/empresa.schema";

export interface EmpresaListItem {
  id: string;
  razaoSocial: string;
  nomeFantasia: string;
  cnpj: string;
  email: string | null;
  telefone: string | null;
  endereco: string | null;
  regimeTributario: string | null;
  inscricaoEstadual: string | null;
  inscricaoMunicipal: string | null;
  ativo: boolean;
}

async function fetchJson<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
  const res = await fetch(input, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error ?? "Erro inesperado");
  }
  return data as T;
}

export function useEmpresas() {
  return useQuery({
    queryKey: ["empresas"],
    queryFn: () => fetchJson<EmpresaListItem[]>("/api/empresas"),
  });
}

export function useCreateEmpresa() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: EmpresaInput) =>
      fetchJson<EmpresaListItem>("/api/empresas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["empresas"] }),
  });
}

export function useUpdateEmpresa(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: EmpresaInput) =>
      fetchJson<EmpresaListItem>(`/api/empresas/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["empresas"] }),
  });
}
