-- AlterTable
ALTER TABLE "Orcamento" ADD COLUMN     "linkPublicoToken" TEXT,
ADD COLUMN     "respondidoEm" TIMESTAMP(3);

-- CreateIndex
CREATE UNIQUE INDEX "Orcamento_linkPublicoToken_key" ON "Orcamento"("linkPublicoToken");
