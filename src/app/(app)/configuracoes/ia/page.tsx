import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { getConfiguracaoIAMascarada } from "@/server/services/openai.service";
import { IaConfigClient } from "@/components/configuracoes/ia-config-client";

export default async function ConfiguracaoIAPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (session.papel !== "ADMIN") redirect("/dashboard");

  const config = await getConfiguracaoIAMascarada(session.empresaId);

  return <IaConfigClient initial={config} />;
}
