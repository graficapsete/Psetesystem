"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

export interface OfxTransacaoDTO {
  fitid: string;
  data: string;
  valorCentavos: number;
  descricao: string;
  tipo: string | null;
}

export interface SugestaoConciliacaoDTO {
  transacao: OfxTransacaoDTO;
  sugestao: {
    tipo: "CONTA_PAGAR" | "CONTA_RECEBER";
    id: string;
    descricao: string;
    valorCentavos: number;
    dataVencimento: string;
  } | null;
}

async function fetchJson<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
  const res = await fetch(input, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Erro inesperado");
  return data as T;
}

export function useImportarOfx() {
  return useMutation({
    mutationFn: (formData: FormData) =>
      fetchJson<SugestaoConciliacaoDTO[]>("/api/financeiro/conciliacao/importar", {
        method: "POST",
        body: formData,
      }),
  });
}

export function useConfirmarConciliacao() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { tipo: "CONTA_PAGAR" | "CONTA_RECEBER"; id: string; data: string }) =>
      fetchJson("/api/financeiro/conciliacao/confirmar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["contas-pagar"] });
      qc.invalidateQueries({ queryKey: ["contas-receber"] });
      qc.invalidateQueries({ queryKey: ["fluxo-caixa"] });
    },
  });
}

export function useCriarLancamentoManual() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { tipo: "ENTRADA" | "SAIDA"; descricao: string; valorCentavos: number; data: string }) =>
      fetchJson("/api/financeiro/conciliacao/lancamento-manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["fluxo-caixa"] }),
  });
}
