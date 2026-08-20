import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { listEmpresasDoUsuario } from "@/server/services/empresas.service";
import { EmpresasClient } from "@/components/empresas/empresas-client";

export default async function EmpresasPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (session.papel !== "ADMIN") redirect("/dashboard");

  const empresas = await listEmpresasDoUsuario(session.usuario.id);

  return (
    <EmpresasClient
      initialData={empresas.map((e) => ({
        id: e.id,
        razaoSocial: e.razaoSocial,
        nomeFantasia: e.nomeFantasia,
        cnpj: e.cnpj,
        email: e.email,
        telefone: e.telefone,
        endereco: e.endereco,
        regimeTributario: e.regimeTributario,
        inscricaoEstadual: e.inscricaoEstadual,
        inscricaoMunicipal: e.inscricaoMunicipal,
        ativo: e.ativo,
      }))}
      empresaAtivaId={session.empresaId}
    />
  );
}
