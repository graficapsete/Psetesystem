"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export interface OrdemProducaoItem {
  id: string;
  numero: number;
  boardId: string;
  colunaId: string;
  posicao: number;
  prioridade: string;
  prazoEntrega: string | null;
  orcamento: {
    totalCentavos: number;
    cliente: { nome: string };
    itens: { produtoTemplate: { categoria: string | null } | null }[];
  };
  responsaveis: { funcionario: { id: string; nome: string } }[];
}

export interface KanbanColunaItem {
  id: string;
  nome: string;
  ordem: number;
  cor: string | null;
  wipLimit: number | null;
}

export interface QuadroPCP {
  id: string;
  colunas: KanbanColunaItem[];
  ordensProducao: OrdemProducaoItem[];
}

async function fetchJson<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
  const res = await fetch(input, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Erro inesperado");
  return data as T;
}

export function useQuadroPCP(initialData?: QuadroPCP) {
  return useQuery({
    queryKey: ["pcp-quadro"],
    queryFn: () => fetchJson<QuadroPCP>("/api/pcp/quadro"),
    initialData,
  });
}

export function useMoverOrdemProducao() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, colunaId, posicao }: { id: string; colunaId: string; posicao: number }) =>
      fetchJson(`/api/pcp/ordens/${id}/mover`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ colunaId, posicao }),
      }),
    onMutate: async ({ id, colunaId, posicao }) => {
      await qc.cancelQueries({ queryKey: ["pcp-quadro"] });
      const anterior = qc.getQueryData<QuadroPCP>(["pcp-quadro"]);
      if (anterior) {
        qc.setQueryData<QuadroPCP>(["pcp-quadro"], {
          ...anterior,
          ordensProducao: anterior.ordensProducao.map((o) =>
            o.id === id ? { ...o, colunaId, posicao } : o,
          ),
        });
      }
      return { anterior };
    },
    onError: (_err, _vars, context) => {
      if (context?.anterior) qc.setQueryData(["pcp-quadro"], context.anterior);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["pcp-quadro"] }),
  });
}
