-- AlterTable
ALTER TABLE "Orcamento" ADD COLUMN     "observacoesFinanceiro" TEXT,
ADD COLUMN     "observacoesProducao" TEXT;

-- CreateTable
CREATE TABLE "OrcamentoCustoAdicional" (
    "id" TEXT NOT NULL,
    "orcamentoId" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "horas" DOUBLE PRECISION,
    "valorHoraCentavos" INTEGER,
    "valorCentavos" INTEGER NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrcamentoCustoAdicional_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "OrcamentoCustoAdicional_orcamentoId_idx" ON "OrcamentoCustoAdicional"("orcamentoId");

-- AddForeignKey
ALTER TABLE "OrcamentoCustoAdicional" ADD CONSTRAINT "OrcamentoCustoAdicional_orcamentoId_fkey" FOREIGN KEY ("orcamentoId") REFERENCES "Orcamento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

