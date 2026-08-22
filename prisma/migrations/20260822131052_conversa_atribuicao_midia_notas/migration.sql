-- AlterTable
ALTER TABLE "Conversa" ADD COLUMN     "atendidoPorId" TEXT;

-- AlterTable
ALTER TABLE "Mensagem" ADD COLUMN     "interna" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "midiaMimeType" TEXT,
ADD COLUMN     "midiaNomeArquivo" TEXT,
ADD COLUMN     "midiaTamanhoBytes" INTEGER,
ADD COLUMN     "midiaTipo" TEXT,
ADD COLUMN     "midiaUrl" TEXT;

-- CreateIndex
CREATE INDEX "Conversa_atendidoPorId_idx" ON "Conversa"("atendidoPorId");

-- AddForeignKey
ALTER TABLE "Conversa" ADD CONSTRAINT "Conversa_atendidoPorId_fkey" FOREIGN KEY ("atendidoPorId") REFERENCES "Funcionario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

