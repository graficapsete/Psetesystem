import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { listCustosFixos } from "@/server/services/precificacao.service";
import { CustosFixosClient } from "@/components/precificacao/custos-fixos-client";

export default async function CustosFixosPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (!["ADMIN", "FINANCEIRO"].includes(session.papel)) redirect("/dashboard");

  const custosFixos = await listCustosFixos(session.empresaId);
  return <CustosFixosClient initialData={custosFixos} podeEditar={session.papel === "ADMIN"} />;
}
