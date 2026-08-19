import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { listCompras } from "@/server/services/compras.service";
import { listFornecedores } from "@/server/services/financeiro.service";
import { listInsumos } from "@/server/services/precificacao.service";
import { ComprasClient } from "@/components/financeiro/compras-client";

export default async function ComprasPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (!["ADMIN", "FINANCEIRO"].includes(session.papel)) redirect("/dashboard");

  const [compras, fornecedores, insumos] = await Promise.all([
    listCompras(session.empresaId),
    listFornecedores(session.empresaId),
    listInsumos(session.empresaId),
  ]);

  return (
    <ComprasClient
      initialData={compras.map((c) => ({
        id: c.id,
        numero: c.numero,
        status: c.status,
        valorTotalCentavos: c.valorTotalCentavos,
        criadoEm: c.criadoEm.toISOString(),
        fornecedor: { nome: c.fornecedor.nome },
        itens: c.itens,
      }))}
      fornecedores={fornecedores.filter((f) => f.ativo).map((f) => ({ id: f.id, nome: f.nome }))}
      insumos={insumos.filter((i) => i.ativo).map((i) => ({ id: i.id, nome: i.nome, unidadeMedida: i.unidadeMedida }))}
    />
  );
}
