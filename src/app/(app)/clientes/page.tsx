import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { listClientes } from "@/server/services/clientes.service";
import { ClientesClient } from "@/components/clientes/clientes-client";

export default async function ClientesPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (!["ADMIN", "VENDEDOR"].includes(session.papel)) redirect("/dashboard");

  const clientes = await listClientes(session.empresaId);

  return (
    <ClientesClient
      initialData={clientes.map((c) => ({
        id: c.id,
        tipoPessoa: c.tipoPessoa,
        nome: c.nome,
        documento: c.documento,
        email: c.email,
        telefone: c.telefone,
        celular: c.celular,
        classificacao: c.classificacao,
        origem: c.origem,
        observacoes: c.observacoes,
        ativo: c.ativo,
      }))}
    />
  );
}
