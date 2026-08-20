import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { getConfiguracaoPrecificacao } from "@/server/services/precificacao.service";
import { ConfiguracaoClient } from "@/components/precificacao/configuracao-client";

export default async function ConfiguracaoPrecificacaoPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (session.papel !== "ADMIN") redirect("/dashboard");

  const config = await getConfiguracaoPrecificacao(session.empresaId);
  return (
    <ConfiguracaoClient
      initialData={{
        margemLucroPadrao: config.margemLucroPadrao,
        impostoPercentualPadrao: config.impostoPercentualPadrao,
        comissaoVendedorPadrao: config.comissaoVendedorPadrao,
        overheadPercentual: config.overheadPercentual,
        tarifaFinanceiraPercentual: config.tarifaFinanceiraPercentual,
        limiteDescontoAprovacaoPercentual: config.limiteDescontoAprovacaoPercentual,
      }}
    />
  );
}
