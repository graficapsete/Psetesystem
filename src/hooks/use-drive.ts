"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ConfiguracaoDriveInput } from "@/lib/validators/drive.schema";

export interface ConfiguracaoDriveDetalhe {
  conectado: boolean;
  contaEmail: string | null;
  pastaRaizNome: string;
  ativo: boolean;
  precisaReconectar: boolean;
  mensagemErro: string | null;
  credenciaisAusentes: boolean;
  conectadoEm: string | null;
  espaco: { usadoBytes: number | null; limiteBytes: number | null } | null;
}

async function fetchJson<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
  const res = await fetch(input, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Erro inesperado");
  return data as T;
}

export function useConfiguracaoDrive() {
  return useQuery({
    queryKey: ["configuracao-drive"],
    queryFn: () => fetchJson<ConfiguracaoDriveDetalhe>("/api/configuracoes/drive"),
  });
}

export function useAtualizarConfiguracaoDrive() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: ConfiguracaoDriveInput) =>
      fetchJson<ConfiguracaoDriveDetalhe>("/api/configuracoes/drive", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: (data) => qc.setQueryData(["configuracao-drive"], data),
  });
}

export function useDesconectarDrive() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => fetchJson<ConfiguracaoDriveDetalhe>("/api/configuracoes/drive", { method: "DELETE" }),
    onSuccess: (data) => qc.setQueryData(["configuracao-drive"], data),
  });
}
