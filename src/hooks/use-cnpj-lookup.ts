"use client";

import { useMutation } from "@tanstack/react-query";

export interface CnpjDados {
  cnpj: string;
  razaoSocial: string;
  nomeFantasia: string;
  email: string;
  telefone: string;
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  uf: string;
  cep: string;
  situacao: string;
  simples: boolean;
  mei: boolean;
}

export function useCnpjLookup() {
  return useMutation({
    mutationFn: async (cnpj: string) => {
      const digits = cnpj.replace(/\D/g, "");
      const res = await fetch(`/api/utilitarios/cnpj/${digits}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Erro ao consultar CNPJ");
      return data as CnpjDados;
    },
  });
}
