import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { listClientes } from "@/server/services/clientes.service";
import { listFuncionariosAtivos } from "@/server/services/funcionarios.service";
import {
  listProdutoTemplatesComComposicao,
  getConfiguracaoPrecificacao,
  getCustoFixoMensalTotal,
} from "@/server/services/precificacao.service";
import { listFormasPagamento } from "@/server/services/financeiro.service";
import { NovoOrcamentoClient } from "@/components/orcamentos/novo-orcamento-client";

export default async function NovoOrcamentoPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (!["ADMIN", "VENDEDOR"].includes(session.papel)) redirect("/dashboard");

  const [clientes, vendedores, templates, config, custoFixoMensalCentavos, formasPagamento] = await Promise.all([
    listClientes(session.empresaId),
    listFuncionariosAtivos(session.empresaId),
    listProdutoTemplatesComComposicao(session.empresaId),
    getConfiguracaoPrecificacao(session.empresaId),
    getCustoFixoMensalTotal(session.empresaId),
    listFormasPagamento(session.empresaId),
  ]);

  return (
    <NovoOrcamentoClient
      clientes={clientes
        .filter((c) => c.ativo)
        .map((c) => ({
          id: c.id,
          nome: c.nome,
          enderecos: c.enderecos.map((e) => ({
            id: e.id,
            logradouro: e.logradouro,
            numero: e.numero,
            bairro: e.bairro,
            cidade: e.cidade,
            uf: e.uf,
          })),
        }))}
      vendedores={vendedores}
      templates={templates}
      formasPagamento={formasPagamento
        .filter((f) => f.ativo)
        .map((f) => ({ id: f.id, nome: f.nome, tarifaFinanceiraPercentual: f.tarifaFinanceiraPercentual }))}
      configPadrao={{
        margemLucro: config.margemLucroPadrao,
        impostoPercentual: config.impostoPercentualPadrao,
        comissaoPercentual: config.comissaoVendedorPadrao,
        overheadPercentual: config.overheadPercentual,
        tarifaFinanceiraPercentual: config.tarifaFinanceiraPercentual,
      }}
      custoFixoMensalCentavos={custoFixoMensalCentavos}
    />
  );
}
