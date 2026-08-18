import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { SelecionarEmpresaForm } from "@/components/auth/selecionar-empresa-form";

export default async function SelecionarEmpresaPage() {
  const session = await getSessionContext();
  if (!session) {
    redirect("/login");
  }

  if (session.empresasDisponiveis.length === 1) {
    redirect("/dashboard");
  }

  return (
    <div className="flex flex-1 items-center justify-center bg-muted/40 p-4">
      <div className="w-full max-w-sm">
        <SelecionarEmpresaForm empresas={session.empresasDisponiveis} />
      </div>
    </div>
  );
}
