import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { listMaquinas } from "@/server/services/precificacao.service";
import { MaquinasClient } from "@/components/precificacao/maquinas-client";

export default async function MaquinasPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (session.papel !== "ADMIN") redirect("/dashboard");

  const maquinas = await listMaquinas(session.empresaId);
  return <MaquinasClient initialData={maquinas} />;
}
