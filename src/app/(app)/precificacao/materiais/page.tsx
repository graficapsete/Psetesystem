import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { listInsumos } from "@/server/services/precificacao.service";
import { MateriaisClient } from "@/components/precificacao/materiais-client";

export default async function MateriaisPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (session.papel !== "ADMIN") redirect("/dashboard");

  const insumos = await listInsumos(session.empresaId);
  return <MateriaisClient initialData={insumos} />;
}
