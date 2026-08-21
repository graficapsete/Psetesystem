
-- CreateTable
CREATE TABLE "FaixaPrecoTemplate" (
    "id" TEXT NOT NULL,
    "produtoTemplateId" TEXT NOT NULL,
    "quantidadeMinima" DOUBLE PRECISION NOT NULL,
    "quantidadeMaxima" DOUBLE PRECISION,
    "precoVendaCentavos" INTEGER NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FaixaPrecoTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FaixaPrecoTemplate_produtoTemplateId_idx" ON "FaixaPrecoTemplate"("produtoTemplateId");

-- AddForeignKey
ALTER TABLE "FaixaPrecoTemplate" ADD CONSTRAINT "FaixaPrecoTemplate_produtoTemplateId_fkey" FOREIGN KEY ("produtoTemplateId") REFERENCES "ProdutoTemplate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

