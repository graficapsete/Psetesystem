import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { Topbar } from "@/components/layout/topbar";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSessionContext();
  if (!session) {
    redirect("/login");
  }
  return (
    <div className="flex min-h-full flex-1">
      <aside className="hidden w-56 shrink-0 border-r py-4 sm:block">
        <div className="mb-4 px-4 text-lg font-semibold">Sistema Psete</div>
        <SidebarNav papel={session.papel} />
      </aside>
      <div className="flex flex-1 flex-col">
        <Topbar
          usuarioNome={session.usuario.nome}
          empresaNome={session.empresaNome}
          empresasDisponiveis={session.empresasDisponiveis}
        />
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}
