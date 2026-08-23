import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { getConfiguracaoDriveMascarada } from "@/server/services/google-drive.service";
import { DriveConfigClient } from "@/components/configuracoes/drive-config-client";

export default async function ConfiguracaoDrivePage() {
  const session = await getSessionContext();
  if (!session) redirect("/login");
  if (session.papel !== "ADMIN") redirect("/dashboard");

  // Sem a cota aqui de propósito: consultar o espaço é uma ida ao Google e seguraria o
  // primeiro render. O client busca o payload completo (com espaço) logo em seguida.
  const config = await getConfiguracaoDriveMascarada(session.empresaId);

  return (
    <Suspense>
      <DriveConfigClient
        initial={{
          ...config,
          conectadoEm: config.conectadoEm ? config.conectadoEm.toISOString() : null,
          espaco: null,
        }}
      />
    </Suspense>
  );
}
