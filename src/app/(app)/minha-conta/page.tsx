import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { MinhaContaClient } from "@/components/conta/minha-conta-client";

export default async function MinhaContaPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");

  return <MinhaContaClient nome={session.usuario.nome} email={session.usuario.email} />;
}
