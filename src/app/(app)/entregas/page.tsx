import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { listEntregas, listOrdensSemEntrega } from "@/server/services/entregas.service";
import { EntregasClient } from "@/components/entregas/entregas-client";

export default async function EntregasPage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (!["ADMIN", "PRODUCAO"].includes(session.papel)) redirect("/dashboard");

  const [entregas, ordens] = await Promise.all([
    listEntregas(session.empresaId),
    listOrdensSemEntrega(session.empresaId),
  ]);

  return (
    <EntregasClient
      initialData={entregas.map((e) => ({
        ...e,
        dataPrevista: e.dataPrevista ? e.dataPrevista.toISOString() : null,
        dataSaida: e.dataSaida ? e.dataSaida.toISOString() : null,
        dataEntrega: e.dataEntrega ? e.dataEntrega.toISOString() : null,
        criadoEm: e.criadoEm.toISOString(),
      }))}
      ordensDisponiveis={ordens}
    />
  );
}
