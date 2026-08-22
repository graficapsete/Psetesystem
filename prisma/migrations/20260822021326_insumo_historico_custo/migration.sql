
-- CreateTable
CREATE TABLE "InsumoHistoricoCusto" (
    "id" TEXT NOT NULL,
    "empresaId" TEXT NOT NULL,
    "insumoId" TEXT NOT NULL,
    "custoUnitarioAnteriorCentavos" INTEGER NOT NULL,
    "custoUnitarioNovoCentavos" INTEGER NOT NULL,
    "origem" TEXT NOT NULL,
    "compraId" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InsumoHistoricoCusto_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "InsumoHistoricoCusto_empresaId_insumoId_criadoEm_idx" ON "InsumoHistoricoCusto"("empresaId", "insumoId", "criadoEm");

-- CreateIndex
CREATE INDEX "InsumoHistoricoCusto_compraId_idx" ON "InsumoHistoricoCusto"("compraId");

-- AddForeignKey
ALTER TABLE "InsumoHistoricoCusto" ADD CONSTRAINT "InsumoHistoricoCusto_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InsumoHistoricoCusto" ADD CONSTRAINT "InsumoHistoricoCusto_insumoId_fkey" FOREIGN KEY ("insumoId") REFERENCES "Insumo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InsumoHistoricoCusto" ADD CONSTRAINT "InsumoHistoricoCusto_compraId_fkey" FOREIGN KEY ("compraId") REFERENCES "Compra"("id") ON DELETE SET NULL ON UPDATE CASCADE;

