import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { BobinasClient } from "@/components/pcp/bobinas-client";

export default async function BobinasPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (!["ADMIN", "PRODUCAO"].includes(session.papel)) redirect("/dashboard");

  return <BobinasClient />;
}
