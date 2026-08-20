import { prisma } from "@/lib/prisma";
import { defaultsConfiguracaoDocumento, type TipoDocumentoPdf } from "@/lib/pdf/blocos";
import type { ConfiguracaoDocumentoInput } from "@/lib/validators/documento-pdf.schema";

export interface ConfiguracaoDocumento {
  template: string;
  blocosVisiveis: Record<string, boolean>;
  ordemExtras: string[];
  textoRodape: string | null;
}

export async function getConfiguracaoDocumento(
  empresaId: string,
  tipo: TipoDocumentoPdf,
): Promise<ConfiguracaoDocumento> {
  const config = await prisma.configuracaoDocumentoPdf.findUnique({
    where: { empresaId_tipo: { empresaId, tipo } },
  });
  if (!config) return defaultsConfiguracaoDocumento(tipo);

  return {
    template: config.template,
    blocosVisiveis: config.blocosVisiveis as Record<string, boolean>,
    ordemExtras: config.ordemExtras as string[],
    textoRodape: config.textoRodape,
  };
}

export async function salvarConfiguracaoDocumento(
  empresaId: string,
  tipo: TipoDocumentoPdf,
  data: ConfiguracaoDocumentoInput,
) {
  return prisma.configuracaoDocumentoPdf.upsert({
    where: { empresaId_tipo: { empresaId, tipo } },
    create: {
      empresaId,
      tipo,
      template: data.template,
      blocosVisiveis: data.blocosVisiveis,
      ordemExtras: data.ordemExtras,
      textoRodape: data.textoRodape || null,
    },
    update: {
      template: data.template,
      blocosVisiveis: data.blocosVisiveis,
      ordemExtras: data.ordemExtras,
      textoRodape: data.textoRodape || null,
    },
  });
}
