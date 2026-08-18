import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { listFuncionarios } from "@/server/services/funcionarios.service";
import { FuncionariosClient } from "@/components/funcionarios/funcionarios-client";

export default async function FuncionariosPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (session.papel !== "ADMIN") redirect("/dashboard");

  const funcionarios = await listFuncionarios(session.empresaId);

  return (
    <FuncionariosClient
      initialData={funcionarios.map((f) => ({
        id: f.id,
        nome: f.nome,
        cargo: f.cargo,
        telefone: f.telefone,
        email: f.email,
        ativo: f.ativo,
        percentualComissao: f.percentualComissao,
        usuario: f.usuario ? { email: f.usuario.email } : null,
      }))}
    />
  );
}
