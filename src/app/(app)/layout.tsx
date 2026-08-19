import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { Topbar } from "@/components/layout/topbar";
import { CommandPalette } from "@/components/layout/command-palette";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSessionContext();
  if (!session) {
    redirect("/login");
  }
  return (
    <div className="flex h-full flex-1 gap-3 p-3">
      <CommandPalette papel={session.papel} />
      <aside className="bg-sidebar text-sidebar-foreground ring-sidebar-border hidden w-56 shrink-0 overflow-y-auto rounded-2xl py-4 shadow-lg ring-1 sm:block">
        <div className="mb-4 px-4 text-lg font-semibold">Sistema Psete</div>
        <SidebarNav papel={session.papel} />
      </aside>
      <div className="flex flex-1 flex-col gap-3 overflow-hidden">
        <Topbar
          usuarioNome={session.usuario.nome}
          empresaNome={session.empresaNome}
          empresasDisponiveis={session.empresasDisponiveis}
        />
        <main className="bg-card ring-foreground/10 flex-1 overflow-y-auto rounded-2xl p-6 shadow-sm ring-1">
          {children}
        </main>
      </div>
    </div>
  );
}
