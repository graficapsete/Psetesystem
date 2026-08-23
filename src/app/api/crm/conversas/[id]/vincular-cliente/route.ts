import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { clienteSchema } from "@/lib/validators/cliente.schema";
import { createCliente } from "@/server/services/clientes.service";
import { vincularClienteAConversa } from "@/server/services/whatsapp.service";

/**
 * Liga a conversa a um cliente — pré-requisito para gerar orçamento, que exige clienteId.
 *
 * Aceita as duas situações reais do atendimento: o contato já é cliente (manda clienteId) ou
 * é gente nova escrevendo pela primeira vez (manda os dados e o cliente é criado aqui).
 * Não dá pra criar cliente só com o que o WhatsApp oferece: documento é obrigatório e único
 * por empresa, então o CPF/CNPJ precisa vir preenchido pela tela.
 */
const bodySchema = z.union([
  z.object({ clienteId: z.string().min(1) }),
  z.object({ novoCliente: clienteSchema }),
]);

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession(["ADMIN", "VENDEDOR"]);

    const body = await request.json().catch(() => null);
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
    }

    const clienteId =
      "clienteId" in parsed.data
        ? parsed.data.clienteId
        : (await createCliente(session.empresaId, parsed.data.novoCliente)).id;

    return NextResponse.json(await vincularClienteAConversa(session.empresaId, id, clienteId));
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
