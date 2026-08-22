"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ConfiguracaoIAInput, SugestaoItemOrcamento, SugestaoInsumo } from "@/lib/validators/ia.schema";

export interface ConfiguracaoIADetalhe {
  modelo: string;
  ativo: boolean;
  apiKeyConfigurada: boolean;
}

async function fetchJson<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
  const res = await fetch(input, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Erro inesperado");
  return data as T;
}

export function useConfiguracaoIA() {
  return useQuery({
    queryKey: ["configuracao-ia"],
    queryFn: () => fetchJson<ConfiguracaoIADetalhe>("/api/configuracoes/ia"),
  });
}

export function useAtualizarConfiguracaoIA() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: ConfiguracaoIAInput) =>
      fetchJson<ConfiguracaoIADetalhe>("/api/configuracoes/ia", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: (data) => qc.setQueryData(["configuracao-ia"], data),
  });
}

// ============ FEATURES DE SUGESTÃO ============

export function useSugerirItensOrcamento() {
  return useMutation({
    mutationFn: (descricao: string) =>
      fetchJson<{ itens: SugestaoItemOrcamento[] }>("/api/orcamentos/sugerir-itens", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ descricao }),
      }),
  });
}

export function useSugerirInsumo() {
  return useMutation({
    mutationFn: (descricao: string) =>
      fetchJson<{ insumo: SugestaoInsumo }>("/api/precificacao/sugerir-insumo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ descricao }),
      }),
  });
}

export function useSugerirResumoPCP() {
  return useMutation({
    mutationFn: () => fetchJson<{ resumo: string }>("/api/pcp/sugerir-resumo", { method: "POST" }),
  });
}

export function useSugerirResumoFinanceiro() {
  return useMutation({
    mutationFn: (params: { dataInicio?: string; dataFim?: string } = {}) =>
      fetchJson<{ resumo: string }>("/api/financeiro/sugerir-resumo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
      }),
  });
}
