"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  InsumoInput,
  MaquinaInput,
  CustoFixoInput,
  ServicoInput,
  ProdutoTemplateInput,
  ComposicaoInsumoInput,
  ComposicaoServicoInput,
  FaixaPrecoTemplateInput,
  ConfiguracaoPrecificacaoInput,
} from "@/lib/validators/precificacao.schema";

export interface Insumo {
  id: string;
  nome: string;
  unidadeMedida: string;
  custoUnitarioCentavos: number;
  percentualPerda: number;
  estoqueAtual: number | null;
  estoqueMinimo: number | null;
  larguraBobinaMetros: number | null;
  ativo: boolean;
  historicoCustos?: { criadoEm: string }[];
}

export interface InsumoHistoricoCustoItem {
  id: string;
  custoUnitarioAnteriorCentavos: number;
  custoUnitarioNovoCentavos: number;
  origem: string;
  compraId: string | null;
  criadoEm: string;
}

export interface Maquina {
  id: string;
  nome: string;
  valorAquisicaoCentavos: number | null;
  vidaUtilMeses: number | null;
  custoManutencaoMensalCentavos: number;
  horasProdutivasMes: number;
  custoHoraCalculadoCentavos: number;
  custoTintaPorM2Centavos: number | null;
  ativo: boolean;
}

export interface CustoFixo {
  id: string;
  descricao: string;
  categoria: string;
  valorMensalCentavos: number;
  ativo: boolean;
}

export interface Servico {
  id: string;
  nome: string;
  maquinaId: string | null;
  maquina: {
    id: string;
    nome: string;
    custoHoraCalculadoCentavos?: number;
    custoTintaPorM2Centavos?: number | null;
  } | null;
  tempoPadraoMinutos: number;
  unidadeReferencia: string;
  custoMaoDeObraHoraCentavos: number;
  ativo: boolean;
}

export interface ProdutoTemplateListItem {
  id: string;
  nome: string;
  categoria: string | null;
  unidadeBase: string;
  descricao: string | null;
  precoVendaManualCentavos: number | null;
  precoMercadoReferenciaCentavos: number | null;
  precoMercadoAtualizadoEm: string | null;
  ativo: boolean;
}

export interface ComposicaoInsumoItem {
  id: string;
  quantidadePorUnidadeBase: number;
  insumo: Insumo;
}

export interface ComposicaoServicoItem {
  id: string;
  quantidadePorUnidadeBase: number;
  servico: Servico;
}

export interface FaixaPrecoItem {
  id: string;
  quantidadeMinima: number;
  quantidadeMaxima: number | null;
  precoVendaCentavos: number;
}

export interface ProdutoTemplateDetalhe extends ProdutoTemplateListItem {
  composicaoInsumos: ComposicaoInsumoItem[];
  composicaoServicos: ComposicaoServicoItem[];
  faixasPreco: FaixaPrecoItem[];
}

export interface ConfiguracaoPrecificacao {
  margemLucroPadrao: number;
  impostoPercentualPadrao: number;
  comissaoVendedorPadrao: number;
  overheadPercentual: number;
  tarifaFinanceiraPercentual: number;
  limiteDescontoAprovacaoPercentual: number;
}

async function fetchJson<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
  const res = await fetch(input, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Erro inesperado");
  return data as T;
}

function crud<TItem, TInput>(base: string, key: string) {
  return {
    useList: () =>
      useQuery({ queryKey: [key], queryFn: () => fetchJson<TItem[]>(base) }),
    useCreate: () => {
      const qc = useQueryClient();
      return useMutation({
        mutationFn: (data: TInput) =>
          fetchJson<TItem>(base, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
          }),
        onSuccess: () => qc.invalidateQueries({ queryKey: [key] }),
      });
    },
    useUpdate: (id: string) => {
      const qc = useQueryClient();
      return useMutation({
        mutationFn: (data: TInput) =>
          fetchJson<TItem>(`${base}/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
          }),
        onSuccess: () => qc.invalidateQueries({ queryKey: [key] }),
      });
    },
    useToggleAtivo: () => {
      const qc = useQueryClient();
      return useMutation({
        mutationFn: ({ id, ativo }: { id: string; ativo: boolean }) =>
          fetchJson<TItem>(`${base}/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ativo }),
          }),
        onSuccess: () => qc.invalidateQueries({ queryKey: [key] }),
      });
    },
  };
}

export const insumosApi = crud<Insumo, InsumoInput>("/api/precificacao/materiais", "insumos");

export function useInsumoHistoricoCusto(insumoId: string, enabled: boolean) {
  return useQuery({
    queryKey: ["insumos", insumoId, "historico-custo"],
    queryFn: () => fetchJson<InsumoHistoricoCustoItem[]>(`/api/precificacao/materiais/${insumoId}/historico-custo`),
    enabled: enabled && !!insumoId,
  });
}
export const maquinasApi = crud<Maquina, MaquinaInput>("/api/precificacao/maquinas", "maquinas");
export const custosFixosApi = crud<CustoFixo, CustoFixoInput>("/api/precificacao/custos-fixos", "custos-fixos");
export const servicosApi = crud<Servico, ServicoInput>("/api/precificacao/servicos", "servicos");
export const templatesApi = crud<ProdutoTemplateListItem, ProdutoTemplateInput>(
  "/api/precificacao/templates",
  "templates",
);

export function useProdutoTemplate(id: string) {
  return useQuery({
    queryKey: ["templates", id],
    queryFn: () => fetchJson<ProdutoTemplateDetalhe>(`/api/precificacao/templates/${id}`),
  });
}

export function useAddComposicaoInsumo(templateId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: ComposicaoInsumoInput) =>
      fetchJson(`/api/precificacao/templates/${templateId}/composicao-insumos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["templates", templateId] }),
  });
}

export function useRemoveComposicaoInsumo(templateId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (composicaoId: string) =>
      fetchJson(`/api/precificacao/templates/${templateId}/composicao-insumos/${composicaoId}`, {
        method: "DELETE",
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["templates", templateId] }),
  });
}

export function useAddComposicaoServico(templateId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: ComposicaoServicoInput) =>
      fetchJson(`/api/precificacao/templates/${templateId}/composicao-servicos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["templates", templateId] }),
  });
}

export function useRemoveComposicaoServico(templateId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (composicaoId: string) =>
      fetchJson(`/api/precificacao/templates/${templateId}/composicao-servicos/${composicaoId}`, {
        method: "DELETE",
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["templates", templateId] }),
  });
}

export function useAddFaixaPreco(templateId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: FaixaPrecoTemplateInput) =>
      fetchJson(`/api/precificacao/templates/${templateId}/faixas-preco`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["templates", templateId] }),
  });
}

export function useRemoveFaixaPreco(templateId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (faixaId: string) =>
      fetchJson(`/api/precificacao/templates/${templateId}/faixas-preco/${faixaId}`, {
        method: "DELETE",
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["templates", templateId] }),
  });
}

export function useImportarTemplateBiblioteca() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (chave: string) =>
      fetchJson<ProdutoTemplateListItem>("/api/precificacao/templates/biblioteca", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chave }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["templates"] });
      qc.invalidateQueries({ queryKey: ["insumos"] });
      qc.invalidateQueries({ queryKey: ["maquinas"] });
      qc.invalidateQueries({ queryKey: ["servicos"] });
    },
  });
}

export function useConfiguracaoPrecificacao() {
  return useQuery({
    queryKey: ["configuracao-precificacao"],
    queryFn: () => fetchJson<ConfiguracaoPrecificacao>("/api/precificacao/configuracao"),
  });
}

export function useUpdateConfiguracaoPrecificacao() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: ConfiguracaoPrecificacaoInput) =>
      fetchJson<ConfiguracaoPrecificacao>("/api/precificacao/configuracao", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["configuracao-precificacao"] }),
  });
}
