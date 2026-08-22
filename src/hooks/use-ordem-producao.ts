"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export interface ApontamentoItem {
  id: string;
  inicio: string;
  fim: string | null;
  funcionario: { id: string; nome: string } | null;
}

export interface EtapaItem {
  id: string;
  descricao: string;
  concluida: boolean;
  ordem: number;
  concluidaEm: string | null;
  tempoPlanejadoMinutos: number | null;
  apontamentos: ApontamentoItem[];
}

export interface ArquivoArteItem {
  id: string;
  nomeArquivo: string;
  mimeType: string;
  tamanhoBytes: number;
  criadoEm: string;
  enviadoPor: { id: string; nome: string } | null;
}

export interface EtapaColunaItem {
  id: string;
  nome: string;
  cor: string | null;
  ordem: number;
}

export interface OrdemProducaoDetalhe {
  id: string;
  numero: number;
  colunaId: string;
  colunas: EtapaColunaItem[];
  prioridade: string;
  prazoEntrega: string | null;
  observacoes: string | null;
  criadoEm: string;
  concluidoEm: string | null;
  orcamento: {
    numero: number;
    totalCentavos: number;
    cliente: { nome: string; telefone: string | null };
    formaPagamento: string | null;
    itens: { id: string; descricao: string; quantidade: number }[];
  };
  etapas: EtapaItem[];
  responsaveis: { funcionario: { id: string; nome: string } }[];
  arquivos: ArquivoArteItem[];
  materiaisBobina: { id: string; nome: string }[];
}

async function fetchJson<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
  const res = await fetch(input, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Erro inesperado");
  return data as T;
}

function ordemQueryKey(id: string) {
  return ["ordem-producao", id];
}

export function useOrdemProducao(id: string, initialData?: OrdemProducaoDetalhe) {
  return useQuery({
    queryKey: ordemQueryKey(id),
    queryFn: () => fetchJson<OrdemProducaoDetalhe>(`/api/pcp/ordens/${id}`),
    initialData,
  });
}

export function useCriarEtapa(ordemId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { descricao: string; tempoPlanejadoMinutos?: number | null }) =>
      fetchJson(`/api/pcp/ordens/${ordemId}/etapas`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ordemQueryKey(ordemId) }),
  });
}

export function useIniciarEtapa(ordemId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (etapaId: string) =>
      fetchJson(`/api/pcp/ordens/${ordemId}/etapas/${etapaId}/iniciar`, { method: "POST" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ordemQueryKey(ordemId) }),
  });
}

export function usePararEtapa(ordemId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (etapaId: string) =>
      fetchJson(`/api/pcp/ordens/${ordemId}/etapas/${etapaId}/parar`, { method: "POST" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ordemQueryKey(ordemId) }),
  });
}

export function useConcluirEtapa(ordemId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (etapaId: string) =>
      fetchJson(`/api/pcp/ordens/${ordemId}/etapas/${etapaId}/concluir`, { method: "POST" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ordemQueryKey(ordemId) }),
  });
}

export function useReabrirEtapa(ordemId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (etapaId: string) =>
      fetchJson(`/api/pcp/ordens/${ordemId}/etapas/${etapaId}/reabrir`, { method: "POST" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ordemQueryKey(ordemId) }),
  });
}

export function useAtribuirResponsavel(ordemId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (funcionarioId: string) =>
      fetchJson(`/api/pcp/ordens/${ordemId}/responsaveis`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ funcionarioId }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ordemQueryKey(ordemId) }),
  });
}

export function useRemoverResponsavel(ordemId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (funcionarioId: string) =>
      fetchJson(`/api/pcp/ordens/${ordemId}/responsaveis/${funcionarioId}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ordemQueryKey(ordemId) }),
  });
}

export function useUploadArquivoArte(ordemId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`/api/pcp/ordens/${ordemId}/arquivos`, { method: "POST", body: formData });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Erro inesperado");
      return data as ArquivoArteItem;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ordemQueryKey(ordemId) }),
  });
}

export function useDeletarArquivoArte(ordemId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (arquivoId: string) =>
      fetchJson(`/api/pcp/ordens/${ordemId}/arquivos/${arquivoId}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ordemQueryKey(ordemId) }),
  });
}
