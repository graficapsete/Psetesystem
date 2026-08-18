import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { listServicos, listMaquinas } from "@/server/services/precificacao.service";
import { ServicosClient } from "@/components/precificacao/servicos-client";

export default async function ServicosPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (session.papel !== "ADMIN") redirect("/dashboard");

  const [servicos, maquinas] = await Promise.all([
    listServicos(session.empresaId),
    listMaquinas(session.empresaId),
  ]);

  return (
    <ServicosClient
      initialData={servicos}
      maquinas={maquinas.filter((m) => m.ativo).map((m) => ({ id: m.id, nome: m.nome }))}
    />
  );
}
