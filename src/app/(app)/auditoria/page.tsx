import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { listAuditLog } from "@/server/services/auditoria.service";
import { AuditoriaClient } from "@/components/auditoria/auditoria-client";

export default async function AuditoriaPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (session.papel !== "ADMIN") redirect("/dashboard");

  const eventos = await listAuditLog(session.empresaId);

  return (
    <AuditoriaClient
      initialData={eventos.map((e) => ({
        id: e.id,
        usuarioNome: e.usuarioNome,
        acao: e.acao,
        entidade: e.entidade,
        entidadeId: e.entidadeId,
        descricao: e.descricao,
        criadoEm: e.criadoEm.toISOString(),
      }))}
    />
  );
}
