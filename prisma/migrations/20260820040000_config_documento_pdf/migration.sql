-- AlterTable
ALTER TABLE "OrdemProducao" ADD COLUMN     "linkPublicoToken" TEXT;

-- CreateTable
CREATE TABLE "ConfiguracaoDocumentoPdf" (
    "id" TEXT NOT NULL,
    "empresaId" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "template" TEXT NOT NULL DEFAULT 'PADRAO',
    "blocosVisiveis" JSONB NOT NULL DEFAULT '{}',
    "ordemExtras" JSONB NOT NULL DEFAULT '[]',
    "textoRodape" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ConfiguracaoDocumentoPdf_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ConfiguracaoDocumentoPdf_empresaId_tipo_key" ON "ConfiguracaoDocumentoPdf"("empresaId", "tipo");

-- CreateIndex
CREATE UNIQUE INDEX "OrdemProducao_linkPublicoToken_key" ON "OrdemProducao"("linkPublicoToken");

-- AddForeignKey
ALTER TABLE "ConfiguracaoDocumentoPdf" ADD CONSTRAINT "ConfiguracaoDocumentoPdf_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE CASCADE ON UPDATE CASCADE;

