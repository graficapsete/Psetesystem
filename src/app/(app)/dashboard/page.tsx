import { getSessionContext } from "@/lib/auth/session";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default async function DashboardPage() {
  const session = await getSessionContext();

  return (
    <div className="grid gap-4">
      <div>
        <h1 className="text-2xl font-semibold">Olá, {session?.usuario.nome}</h1>
        <p className="text-muted-foreground">Visão geral de {session?.empresaNome}</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Bem-vindo ao Sistema Psete</CardTitle>
          <CardDescription>
            Os módulos de clientes, precificação, orçamentos, PCP, financeiro, relatórios e CRM
            serão liberados nas próximas fases de implementação.
          </CardDescription>
        </CardHeader>
        <CardContent />
      </Card>
    </div>
  );
}
