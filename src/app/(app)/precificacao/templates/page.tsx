import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { listProdutoTemplates } from "@/server/services/precificacao.service";
import { TemplatesClient } from "@/components/precificacao/templates-client";

export default async function TemplatesPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (session.papel !== "ADMIN") redirect("/dashboard");

  const templates = await listProdutoTemplates(session.empresaId);
  return (
    <TemplatesClient
      initialData={templates.map((t) => ({
        ...t,
        precoMercadoAtualizadoEm: t.precoMercadoAtualizadoEm?.toISOString() ?? null,
      }))}
    />
  );
}
