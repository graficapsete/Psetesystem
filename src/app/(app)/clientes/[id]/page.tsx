import { notFound, redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { getCliente } from "@/server/services/clientes.service";
import { ClienteDetalheClient } from "@/components/clientes/cliente-detalhe-client";

export default async function ClienteDetalhePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (!["ADMIN", "VENDEDOR"].includes(session.papel)) redirect("/dashboard");

  const cliente = await getCliente(session.empresaId, id);
  if (!cliente) notFound();

  return (
    <ClienteDetalheClient
      cliente={{
        id: cliente.id,
        tipoPessoa: cliente.tipoPessoa,
        nome: cliente.nome,
        documento: cliente.documento,
        email: cliente.email,
        telefone: cliente.telefone,
        celular: cliente.celular,
        classificacao: cliente.classificacao,
        origem: cliente.origem,
        observacoes: cliente.observacoes,
        ativo: cliente.ativo,
        contatos: cliente.contatos,
        enderecos: cliente.enderecos,
      }}
    />
  );
}
