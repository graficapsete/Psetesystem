-- CreateEnum
CREATE TYPE "StatusEntrega" AS ENUM ('AGUARDANDO', 'SAIU_PARA_ENTREGA', 'ENTREGUE');

-- CreateTable
CREATE TABLE "Entrega" (
    "id" TEXT NOT NULL,
    "empresaId" TEXT NOT NULL,
    "ordemProducaoId" TEXT NOT NULL,
    "status" "StatusEntrega" NOT NULL DEFAULT 'AGUARDANDO',
    "responsavel" TEXT,
    "endereco" TEXT,
    "dataPrevista" TIMESTAMP(3),
    "dataSaida" TIMESTAMP(3),
    "dataEntrega" TIMESTAMP(3),
    "observacoes" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Entrega_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Entrega_ordemProducaoId_key" ON "Entrega"("ordemProducaoId");

-- CreateIndex
CREATE INDEX "Entrega_empresaId_status_idx" ON "Entrega"("empresaId", "status");

-- AddForeignKey
ALTER TABLE "Entrega" ADD CONSTRAINT "Entrega_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Entrega" ADD CONSTRAINT "Entrega_ordemProducaoId_fkey" FOREIGN KEY ("ordemProducaoId") REFERENCES "OrdemProducao"("id") ON DELETE CASCADE ON UPDATE CASCADE;

