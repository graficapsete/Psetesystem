"use client";

import { useMutation } from "@tanstack/react-query";
import type { AlterarSenhaInput, ResetarSenhaInput } from "@/lib/validators/conta.schema";

async function fetchJson<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
  const res = await fetch(input, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Erro inesperado");
  return data as T;
}

export function useAlterarSenha() {
  return useMutation({
    mutationFn: (data: AlterarSenhaInput) =>
      fetchJson("/api/conta/senha", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
  });
}

export function useRedefinirSenhaFuncionario(funcionarioId: string) {
  return useMutation({
    mutationFn: (data: ResetarSenhaInput) =>
      fetchJson(`/api/funcionarios/${funcionarioId}/redefinir-senha`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
  });
}
