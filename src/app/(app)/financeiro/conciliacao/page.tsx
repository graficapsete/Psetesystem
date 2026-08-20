import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { ConciliacaoClient } from "@/components/financeiro/conciliacao-client";

export default async function ConciliacaoPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (!["ADMIN", "FINANCEIRO"].includes(session.papel)) redirect("/dashboard");

  return <ConciliacaoClient />;
}
