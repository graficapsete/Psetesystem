"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ClienteInput, ClienteContatoInput, ClienteEnderecoInput } from "@/lib/validators/cliente.schema";

export interface ClienteListItem {
  id: string;
  tipoPessoa: string;
  nome: string;
  documento: string;
  email: string | null;
  telefone: string | null;
  celular: string | null;
  classificacao: number | null;
  origem: string | null;
  observacoes: string | null;
  ativo: boolean;
}

export interface ClienteContatoItem {
  id: string;
  nome: string;
  cargo: string | null;
  telefone: string | null;
  email: string | null;
  principal: boolean;
}

export interface ClienteEnderecoItem {
  id: string;
  tipo: string;
  logradouro: string;
  numero: string | null;
  complemento: string | null;
  bairro: string | null;
  cidade: string;
  uf: string;
  cep: string | null;
}

export interface ClienteDetalhe extends ClienteListItem {
  contatos: ClienteContatoItem[];
  enderecos: ClienteEnderecoItem[];
}

async function fetchJson<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
  const res = await fetch(input, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error ?? "Erro inesperado");
  }
  return data as T;
}

export function useClientes() {
  return useQuery({
    queryKey: ["clientes"],
    queryFn: () => fetchJson<ClienteListItem[]>("/api/clientes"),
  });
}

export function useCliente(id: string) {
  return useQuery({
    queryKey: ["clientes", id],
    queryFn: () => fetchJson<ClienteDetalhe>(`/api/clientes/${id}`),
  });
}

export function useCreateCliente() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: ClienteInput) =>
      fetchJson<ClienteListItem>("/api/clientes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["clientes"] }),
  });
}

export function useUpdateCliente(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: ClienteInput) =>
      fetchJson<ClienteListItem>(`/api/clientes/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["clientes"] });
      queryClient.invalidateQueries({ queryKey: ["clientes", id] });
    },
  });
}

export function useToggleClienteAtivo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ativo }: { id: string; ativo: boolean }) =>
      fetchJson<ClienteListItem>(`/api/clientes/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ativo }),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["clientes"] }),
  });
}

export function useAddContato(clienteId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: ClienteContatoInput) =>
      fetchJson<ClienteContatoItem>(`/api/clientes/${clienteId}/contatos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["clientes", clienteId] }),
  });
}

export function useRemoveContato(clienteId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (contatoId: string) =>
      fetchJson(`/api/clientes/${clienteId}/contatos/${contatoId}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["clientes", clienteId] }),
  });
}

export function useAddEndereco(clienteId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: ClienteEnderecoInput) =>
      fetchJson<ClienteEnderecoItem>(`/api/clientes/${clienteId}/enderecos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["clientes", clienteId] }),
  });
}

export function useRemoveEndereco(clienteId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (enderecoId: string) =>
      fetchJson(`/api/clientes/${clienteId}/enderecos/${enderecoId}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["clientes", clienteId] }),
  });
}
