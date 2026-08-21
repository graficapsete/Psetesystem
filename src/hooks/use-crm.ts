"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { LeadInput, LeadUpdateInput, AtividadeInput, OportunidadeUpdateInput } from "@/lib/validators/crm.schema";

export interface Lead {
  id: string;
  nome: string;
  telefone: string | null;
  email: string | null;
  origem: string;
  criadoEm: string;
  oportunidades: { id: string }[];
}

export interface OportunidadeItem {
  id: string;
  boardId: string;
  colunaId: string;
  posicao: number;
  titulo: string;
  valorEstimadoCentavos: number | null;
  lead: { nome: string; telefone: string | null };
  vendedor: { nome: string } | null;
}

export interface KanbanColunaItem {
  id: string;
  nome: string;
  ordem: number;
  cor: string | null;
  wipLimit: number | null;
}

export interface PipelineCRM {
  id: string;
  colunas: KanbanColunaItem[];
  oportunidades: OportunidadeItem[];
}

async function fetchJson<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
  const res = await fetch(input, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Erro inesperado");
  return data as T;
}

export function useLeads() {
  return useQuery({ queryKey: ["leads"], queryFn: () => fetchJson<Lead[]>("/api/crm/leads") });
}

export function useCreateLead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: LeadInput) =>
      fetchJson<Lead>("/api/crm/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["leads"] });
      qc.invalidateQueries({ queryKey: ["crm-pipeline"] });
    },
  });
}

export function useUpdateLead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: { id: string } & LeadUpdateInput) =>
      fetchJson<Lead>(`/api/crm/leads/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["leads"] }),
  });
}

export function useDeleteLead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => fetchJson(`/api/crm/leads/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["leads"] }),
  });
}

export function usePipelineCRM(initialData?: PipelineCRM) {
  return useQuery({
    queryKey: ["crm-pipeline"],
    queryFn: () => fetchJson<PipelineCRM>("/api/crm/pipeline"),
    initialData,
  });
}

export function useMoverOportunidade() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, colunaId, posicao }: { id: string; colunaId: string; posicao: number }) =>
      fetchJson(`/api/crm/oportunidades/${id}/mover`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ colunaId, posicao }),
      }),
    onMutate: async ({ id, colunaId, posicao }) => {
      await qc.cancelQueries({ queryKey: ["crm-pipeline"] });
      const anterior = qc.getQueryData<PipelineCRM>(["crm-pipeline"]);
      if (anterior) {
        qc.setQueryData<PipelineCRM>(["crm-pipeline"], {
          ...anterior,
          oportunidades: anterior.oportunidades.map((o) => (o.id === id ? { ...o, colunaId, posicao } : o)),
        });
      }
      return { anterior };
    },
    onError: (_err, _vars, context) => {
      if (context?.anterior) qc.setQueryData(["crm-pipeline"], context.anterior);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["crm-pipeline"] }),
  });
}

export interface AtividadeItem {
  id: string;
  tipo: string;
  descricao: string;
  dataPrevista: string | null;
  concluida: boolean;
  criadoEm: string;
}

export interface OportunidadeDetalhe extends OportunidadeItem {
  lead: { id: string; nome: string; telefone: string | null; email: string | null; origem: string };
  vendedor: { id: string; nome: string } | null;
  atividades: AtividadeItem[];
  perdido: boolean;
  motivoPerda: string | null;
}

export function useOportunidade(id: string | null) {
  return useQuery({
    queryKey: ["oportunidade", id],
    queryFn: () => fetchJson<OportunidadeDetalhe>(`/api/crm/oportunidades/${id}`),
    enabled: !!id,
  });
}

function invalidarOportunidade(qc: ReturnType<typeof useQueryClient>, oportunidadeId: string) {
  qc.invalidateQueries({ queryKey: ["oportunidade", oportunidadeId] });
  qc.invalidateQueries({ queryKey: ["crm-pipeline"] });
}

export function useUpdateOportunidade(oportunidadeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: OportunidadeUpdateInput) =>
      fetchJson(`/api/crm/oportunidades/${oportunidadeId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => invalidarOportunidade(qc, oportunidadeId),
  });
}

export function useMarcarOportunidadePerdida(oportunidadeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (motivoPerda: string) =>
      fetchJson(`/api/crm/oportunidades/${oportunidadeId}/perder`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ motivoPerda }),
      }),
    onSuccess: () => invalidarOportunidade(qc, oportunidadeId),
  });
}

export function useAddAtividade(oportunidadeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: AtividadeInput) =>
      fetchJson(`/api/crm/oportunidades/${oportunidadeId}/atividades`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["oportunidade", oportunidadeId] }),
  });
}

export function useToggleAtividadeConcluida(oportunidadeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, concluida }: { id: string; concluida: boolean }) =>
      fetchJson(`/api/crm/atividades/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ concluida }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["oportunidade", oportunidadeId] }),
  });
}

export function useDeleteAtividade(oportunidadeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => fetchJson(`/api/crm/atividades/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["oportunidade", oportunidadeId] }),
  });
}
