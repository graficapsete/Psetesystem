import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { AppShell } from "@/components/layout/app-shell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSessionContext();
  if (!session) {
    redirect("/login");
  }
  return (
    <AppShell
      papel={session.papel}
      usuarioNome={session.usuario.nome}
      empresaNome={session.empresaNome}
      empresasDisponiveis={session.empresasDisponiveis}
    >
      {children}
    </AppShell>
  );
}
