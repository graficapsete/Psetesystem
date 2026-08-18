import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { clienteSchema } from "@/lib/validators/cliente.schema";
import { getCliente, updateCliente, setClienteAtivo } from "@/server/services/clientes.service";
import { z } from "zod";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession();
    const cliente = await getCliente(session.empresaId, id);
    if (!cliente) return NextResponse.json({ error: "Cliente não encontrado" }, { status: 404 });
    return NextResponse.json(cliente);
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireSession(["ADMIN", "VENDEDOR"]);
    const body = await request.json().catch(() => null);

    const toggleAtivo = z.object({ ativo: z.boolean() }).safeParse(body);
    if (toggleAtivo.success && Object.keys(body).length === 1) {
      const cliente = await setClienteAtivo(session.empresaId, id, toggleAtivo.data.ativo);
      return NextResponse.json(cliente);
    }

    const parsed = clienteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
    }
    const cliente = await updateCliente(session.empresaId, id, parsed.data);
    return NextResponse.json(cliente);
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
