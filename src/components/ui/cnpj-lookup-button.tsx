"use client";

import { Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useCnpjLookup, type CnpjDados } from "@/hooks/use-cnpj-lookup";

export function CnpjLookupButton({
  cnpj,
  onResult,
}: {
  cnpj: string;
  onResult: (dados: CnpjDados) => void;
}) {
  const lookup = useCnpjLookup();
  const digits = cnpj.replace(/\D/g, "");
  const habilitado = digits.length === 14;

  async function buscar() {
    try {
      const dados = await lookup.mutateAsync(digits);
      onResult(dados);
      toast.success("Dados do CNPJ preenchidos automaticamente");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao consultar CNPJ");
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={!habilitado || lookup.isPending}
      onClick={buscar}
      title={habilitado ? "Buscar dados na Receita Federal" : "Informe os 14 dígitos do CNPJ"}
    >
      {lookup.isPending ? <Loader2 className="size-3.5 animate-spin" /> : <Search className="size-3.5" />}
      Buscar CNPJ
    </Button>
  );
}
