-- AlterTable
ALTER TABLE "ArquivoArte" ADD COLUMN     "driveFileId" TEXT;

-- AlterTable
ALTER TABLE "Conversa" ADD COLUMN     "driveFolderId" TEXT;

-- AlterTable
ALTER TABLE "Mensagem" ADD COLUMN     "midiaDriveFileId" TEXT;

-- AlterTable
ALTER TABLE "OrdemProducao" ADD COLUMN     "driveFolderId" TEXT;

-- CreateTable
CREATE TABLE "ConfiguracaoDrive" (
    "id" TEXT NOT NULL,
    "empresaId" TEXT NOT NULL,
    "refreshTokenCifrada" TEXT,
    "contaEmail" TEXT,
    "pastaRaizId" TEXT,
    "pastaRaizNome" TEXT NOT NULL DEFAULT 'Sistema Psete',
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "erroUltimaChamada" TEXT,
    "conectadoEm" TIMESTAMP(3),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ConfiguracaoDrive_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ConfiguracaoDrive_empresaId_key" ON "ConfiguracaoDrive"("empresaId");

-- AddForeignKey
ALTER TABLE "ConfiguracaoDrive" ADD CONSTRAINT "ConfiguracaoDrive_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE CASCADE ON UPDATE CASCADE;
