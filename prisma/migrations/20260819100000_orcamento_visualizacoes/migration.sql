-- CreateTable
CREATE TABLE "OrcamentoVisualizacao" (
    "id" TEXT NOT NULL,
    "orcamentoId" TEXT NOT NULL,
    "visualizadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrcamentoVisualizacao_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "OrcamentoVisualizacao_orcamentoId_idx" ON "OrcamentoVisualizacao"("orcamentoId");

-- AddForeignKey
ALTER TABLE "OrcamentoVisualizacao" ADD CONSTRAINT "OrcamentoVisualizacao_orcamentoId_fkey" FOREIGN KEY ("orcamentoId") REFERENCES "Orcamento"("id") ON DELETE CASCADE ON UPDATE CASCADE;
