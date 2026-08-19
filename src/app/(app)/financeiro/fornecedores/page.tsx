import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { listFornecedores } from "@/server/services/financeiro.service";
import { FornecedoresClient } from "@/components/financeiro/fornecedores-client";

export default async function FornecedoresPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (!["ADMIN", "FINANCEIRO"].includes(session.papel)) redirect("/dashboard");

  const fornecedores = await listFornecedores(session.empresaId);
  return <FornecedoresClient initialData={fornecedores} />;
}
