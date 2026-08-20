"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  FornecedorInput,
  ContaPagarInput,
  ContaReceberInput,
  FormaPagamentoInput,
} from "@/lib/validators/financeiro.schema";

export interface FormaPagamento {
  id: string;
  nome: string;
  numeroParcelasPadrao: number;
  intervaloDiasParcelas: number;
  prazoPrimeiroVencimentoDias: number;
  tarifaFinanceiraPercentual: number;
  ativo: boolean;
}

export interface Fornecedor {
  id: string;
  nome: string;
  documento: string | null;
  telefone: string | null;
  email: string | null;
  ativo: boolean;
}

export interface ContaPagar {
  id: string;
  descricao: string;
  categoria: string | null;
  valorCentavos: number;
  dataVencimento: string;
  dataPagamento: string | null;
  status: string;
  recorrente: boolean;
  fornecedor: { nome: string } | null;
}

export interface ContaReceber {
  id: string;
  descricao: string;
  valorCentavos: number;
  dataVencimento: string;
  dataRecebimento: string | null;
  status: string;
  numeroParcela: number;
  totalParcelas: number;
  cliente: { nome: string };
}

export interface LancamentoCaixa {
  id: string;
  tipo: string;
  descricao: string;
  valorCentavos: number;
  data: string;
  origem: string | null;
}

export interface ResumoFluxoCaixa {
  lancamentos: LancamentoCaixa[];
  entradasCentavos: number;
  saidasCentavos: number;
  saldoCentavos: number;
}

async function fetchJson<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
  const res = await fetch(input, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Erro inesperado");
  return data as T;
}

// ---- Formas de pagamento ----
export function useFormasPagamento() {
  return useQuery({
    queryKey: ["formas-pagamento"],
    queryFn: () => fetchJson<FormaPagamento[]>("/api/financeiro/formas-pagamento"),
  });
}
export function useCreateFormaPagamento() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: FormaPagamentoInput) =>
      fetchJson<FormaPagamento>("/api/financeiro/formas-pagamento", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["formas-pagamento"] }),
  });
}
export function useUpdateFormaPagamento(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: FormaPagamentoInput) =>
      fetchJson<FormaPagamento>(`/api/financeiro/formas-pagamento/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["formas-pagamento"] }),
  });
}
export function useToggleFormaPagamentoAtiva() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ativo }: { id: string; ativo: boolean }) =>
      fetchJson(`/api/financeiro/formas-pagamento/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ativo }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["formas-pagamento"] }),
  });
}

// ---- Fornecedores ----
export function useFornecedores() {
  return useQuery({ queryKey: ["fornecedores"], queryFn: () => fetchJson<Fornecedor[]>("/api/financeiro/fornecedores") });
}
export function useCreateFornecedor() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: FornecedorInput) =>
      fetchJson<Fornecedor>("/api/financeiro/fornecedores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["fornecedores"] }),
  });
}
export function useToggleFornecedorAtivo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ativo }: { id: string; ativo: boolean }) =>
      fetchJson(`/api/financeiro/fornecedores/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ativo }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["fornecedores"] }),
  });
}

// ---- Contas a pagar ----
export function useContasPagar() {
  return useQuery({
    queryKey: ["contas-pagar"],
    queryFn: () => fetchJson<ContaPagar[]>("/api/financeiro/contas-a-pagar"),
  });
}
export function useCreateContaPagar() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: ContaPagarInput) =>
      fetchJson<ContaPagar>("/api/financeiro/contas-a-pagar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["contas-pagar"] }),
  });
}
export function useMarcarContaPagarPaga() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => fetchJson(`/api/financeiro/contas-a-pagar/${id}/pagar`, { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["contas-pagar"] });
      qc.invalidateQueries({ queryKey: ["fluxo-caixa"] });
    },
  });
}

// ---- Contas a receber ----
export function useContasReceber() {
  return useQuery({
    queryKey: ["contas-receber"],
    queryFn: () => fetchJson<ContaReceber[]>("/api/financeiro/contas-a-receber"),
  });
}
export function useCreateContaReceber() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: ContaReceberInput) =>
      fetchJson<ContaReceber>("/api/financeiro/contas-a-receber", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["contas-receber"] }),
  });
}
export function useMarcarContaReceberRecebida() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => fetchJson(`/api/financeiro/contas-a-receber/${id}/receber`, { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["contas-receber"] });
      qc.invalidateQueries({ queryKey: ["fluxo-caixa"] });
    },
  });
}

// ---- Fluxo de caixa ----
export function useFluxoCaixa() {
  return useQuery({
    queryKey: ["fluxo-caixa"],
    queryFn: () => fetchJson<ResumoFluxoCaixa>("/api/financeiro/fluxo-de-caixa"),
  });
}
