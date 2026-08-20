"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { OrcamentoInput } from "@/lib/validators/orcamento.schema";

export interface OrcamentoListItem {
  id: string;
  numero: number;
  versao: number;
  status: string;
  totalCentavos: number;
  criadoEm: string;
  cliente: { nome: string };
  vendedor: { nome: string };
}

export interface OrcamentoItemDetalhe {
  id: string;
  descricao: string;
  quantidade: number;
  largura: number | null;
  altura: number | null;
  areaM2: number | null;
  custoMateriaisCentavos: number;
  custoMaoDeObraCentavos: number;
  custoMaquinaCentavos: number;
  custoTotalCentavos: number;
  precoUnitarioCentavos: number;
  precoTotalCentavos: number;
  produtoTemplate: { nome: string; unidadeBase: string } | null;
}

export interface OrcamentoComissionadoDetalhe {
  id: string;
  tipo: string;
  percentual: number;
  nomeExterno: string | null;
  funcionario: { id: string; nome: string } | null;
}

export interface OrcamentoCustoAdicionalDetalhe {
  id: string;
  tipo: string;
  descricao: string;
  horas: number | null;
  valorHoraCentavos: number | null;
  valorCentavos: number;
}

export interface OrcamentoArquivoDetalhe {
  id: string;
  tipo: string;
  nomeArquivo: string;
  mimeType: string;
  tamanhoBytes: number;
  criadoEm: string;
  enviadoPor: { id: string; nome: string } | null;
}

export interface OrcamentoDetalhe extends OrcamentoListItem {
  observacoes: string | null;
  observacoesProducao: string | null;
  observacoesFinanceiro: string | null;
  validadeDias: number;
  trabalho: string | null;
  logistica: string | null;
  campanha: string | null;
  formaPagamento: string | null;
  formaPagamentoRef: { id: string; nome: string } | null;
  condicoesPagamento: string | null;
  tipoFaturamento: string | null;
  margemLucro: number;
  impostoPercentual: number;
  comissaoPercentual: number;
  overheadPercentual: number;
  tarifaFinanceiraPercentual: number;
  subtotalCentavos: number;
  descontoCentavos: number;
  cliente: { id: string; nome: string; documento: string; celular: string | null; telefone: string | null };
  vendedor: { id: string; nome: string };
  atendente: { id: string; nome: string } | null;
  enderecoEntrega: {
    id: string;
    logradouro: string;
    numero: string | null;
    bairro: string | null;
    cidade: string;
    uf: string;
  } | null;
  itens: OrcamentoItemDetalhe[];
  comissionados: OrcamentoComissionadoDetalhe[];
  custosAdicionais: OrcamentoCustoAdicionalDetalhe[];
  arquivos: OrcamentoArquivoDetalhe[];
  ordemProducao: { id: string; numero: number } | null;
  linkPublicoToken: string | null;
  _count: { visualizacoes: number };
  visualizacoes: { visualizadoEm: string }[];
}

async function fetchJson<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
  const res = await fetch(input, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Erro inesperado");
  return data as T;
}

export function useOrcamentos() {
  return useQuery({
    queryKey: ["orcamentos"],
    queryFn: () => fetchJson<OrcamentoListItem[]>("/api/orcamentos"),
  });
}

export function useOrcamento(id: string) {
  return useQuery({
    queryKey: ["orcamentos", id],
    queryFn: () => fetchJson<OrcamentoDetalhe>(`/api/orcamentos/${id}`),
  });
}

export function useCreateOrcamento() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: OrcamentoInput) =>
      fetchJson<{ id: string }>("/api/orcamentos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orcamentos"] }),
  });
}

export function useAtualizarStatusOrcamento(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (status: "ENVIADO" | "APROVADO" | "REJEITADO") =>
      fetchJson(`/api/orcamentos/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["orcamentos"] });
      qc.invalidateQueries({ queryKey: ["orcamentos", id] });
    },
  });
}

export function useConverterEmOrdemProducao(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => fetchJson<{ id: string; numero: number }>(`/api/orcamentos/${id}/converter`, { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["orcamentos"] });
      qc.invalidateQueries({ queryKey: ["orcamentos", id] });
    },
  });
}

export function useUploadOrcamentoArquivo(orcamentoId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ file, tipo }: { file: File; tipo: "VISUALIZACAO" | "PRODUCAO" }) => {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("tipo", tipo);
      const res = await fetch(`/api/orcamentos/${orcamentoId}/arquivos`, { method: "POST", body: formData });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Erro inesperado");
      return data as OrcamentoArquivoDetalhe;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orcamentos", orcamentoId] }),
  });
}

export function useDeletarOrcamentoArquivo(orcamentoId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (arquivoId: string) =>
      fetchJson(`/api/orcamentos/${orcamentoId}/arquivos/${arquivoId}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orcamentos", orcamentoId] }),
  });
}
