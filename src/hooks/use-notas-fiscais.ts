"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export interface NotaFiscalItem {
  id: string;
  tipo: string;
  numero: string;
  serie: string | null;
  chaveAcesso: string | null;
  valorCentavos: number;
  dataEmissao: string;
  status: string;
  observacoes: string | null;
  nomeArquivo: string | null;
  criadoEm: string;
  orcamento: { id: string; numero: number; cliente: { nome: string } } | null;
  contaReceber: { id: string; descricao: string } | null;
  criadoPor: { nome: string } | null;
}

async function fetchJson<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
  const res = await fetch(input, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Erro inesperado");
  return data as T;
}

export function useNotasFiscais(orcamentoId?: string) {
  const query = orcamentoId ? `?orcamentoId=${orcamentoId}` : "";
  return useQuery({
    queryKey: ["notas-fiscais", orcamentoId ?? "todas"],
    queryFn: () => fetchJson<NotaFiscalItem[]>(`/api/notas-fiscais${query}`),
  });
}

export function useCriarNotaFiscal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (formData: FormData) =>
      fetchJson<NotaFiscalItem>("/api/notas-fiscais", { method: "POST", body: formData }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notas-fiscais"] }),
  });
}

export function useCancelarNotaFiscal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => fetchJson<NotaFiscalItem>(`/api/notas-fiscais/${id}`, { method: "PATCH" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notas-fiscais"] }),
  });
}

export function useExcluirNotaFiscal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => fetchJson<{ ok: true }>(`/api/notas-fiscais/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notas-fiscais"] }),
  });
}
