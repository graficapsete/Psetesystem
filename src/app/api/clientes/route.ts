import { NextRequest, NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";
import { clienteSchema } from "@/lib/validators/cliente.schema";
import { createCliente, listClientes } from "@/server/services/clientes.service";

export async function GET() {
  try {
    const session = await requireSession();
    const clientes = await listClientes(session.empresaId);
    return NextResponse.json(clientes);
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireSession(["ADMIN", "VENDEDOR"]);
    const body = await request.json().catch(() => null);
    const parsed = clienteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dados inválidos" }, { status: 400 });
    }
    const cliente = await createCliente(session.empresaId, parsed.data);
    return NextResponse.json(cliente, { status: 201 });
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    if (error instanceof Error && error.message.includes("Unique")) {
      return NextResponse.json({ error: "Já existe um cliente com este documento" }, { status: 409 });
    }
    return NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
