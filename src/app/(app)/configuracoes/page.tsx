import Link from "next/link";
import { redirect } from "next/navigation";
import { Settings } from "lucide-react";
import { getSessionContext } from "@/lib/auth/session";
import { configSecoesVisiveis } from "@/lib/navegacao";

export default async function ConfiguracoesPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");

  // Filtra por item, não por papel da página inteira: Custos Fixos e Formas de Pagamento
  // também são do FINANCEIRO, que perderia acesso se isto fosse exclusivo de ADMIN.
  const secoes = configSecoesVisiveis(session.papel);
  if (secoes.length === 0) redirect("/dashboard");

  return (
    <div className="mx-auto grid max-w-4xl gap-8 p-2">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <Settings className="h-5 w-5" />
          Configurações
        </h1>
        <p className="text-muted-foreground text-sm">
          Cadastros e ajustes que você define uma vez e raramente revisita. Todos continuam alcançáveis pela busca
          rápida (Ctrl+K).
        </p>
      </div>

      {secoes.map((secao) => (
        <section key={secao.id} className="grid gap-3">
          <h2 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">{secao.label}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {secao.itens.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="bg-card ring-foreground/10 hover:ring-primary/40 hover:bg-accent/40 group flex items-start gap-3 rounded-xl p-4 shadow-sm ring-1 transition-all"
                >
                  <span className="bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center rounded-lg">
                    <Icon className="size-4" />
                  </span>
                  <span className="grid gap-0.5">
                    <span className="text-sm font-medium">{item.label}</span>
                    <span className="text-muted-foreground text-xs">{item.descricao}</span>
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
