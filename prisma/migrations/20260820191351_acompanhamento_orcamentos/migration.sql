
-- CreateEnum
CREATE TYPE "ClassificacaoOrcamento" AS ENUM ('SEM_CLASSIFICACAO', 'APENAS_COTACAO', 'FRIO', 'MORNO', 'QUENTE', 'PREVISAO_FECHAMENTO_RAPIDO');

-- CreateEnum
CREATE TYPE "TipoEventoOrcamento" AS ENUM ('LIGACAO', 'REUNIAO', 'EMAIL', 'WHATSAPP', 'NOTA');

-- AlterTable
ALTER TABLE "Orcamento" ADD COLUMN     "classificacao" "ClassificacaoOrcamento" NOT NULL DEFAULT 'SEM_CLASSIFICACAO';

-- CreateTable
CREATE TABLE "OrcamentoEvento" (
    "id" TEXT NOT NULL,
    "orcamentoId" TEXT NOT NULL,
    "tipo" "TipoEventoOrcamento" NOT NULL,
    "descricao" TEXT NOT NULL,
    "criadoPorNome" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrcamentoEvento_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "OrcamentoEvento_orcamentoId_idx" ON "OrcamentoEvento"("orcamentoId");

-- AddForeignKey
ALTER TABLE "OrcamentoEvento" ADD CONSTRAINT "OrcamentoEvento_orcamentoId_fkey" FOREIGN KEY ("orcamentoId") REFERENCES "Orcamento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

