-- AlterTable
ALTER TABLE "Cliente" ADD COLUMN     "celular" TEXT,
ADD COLUMN     "classificacao" INTEGER,
ADD COLUMN     "origem" TEXT;

-- AlterTable
ALTER TABLE "Orcamento" ADD COLUMN     "atendenteId" TEXT,
ADD COLUMN     "campanha" TEXT,
ADD COLUMN     "condicoesPagamento" TEXT,
ADD COLUMN     "enderecoEntregaId" TEXT,
ADD COLUMN     "formaPagamento" TEXT,
ADD COLUMN     "logistica" TEXT,
ADD COLUMN     "tipoFaturamento" TEXT,
ADD COLUMN     "trabalho" TEXT;

-- CreateTable
CREATE TABLE "OrcamentoComissionado" (
    "id" TEXT NOT NULL,
    "orcamentoId" TEXT NOT NULL,
    "funcionarioId" TEXT,
    "nomeExterno" TEXT,
    "tipo" TEXT NOT NULL,
    "percentual" DOUBLE PRECISION NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrcamentoComissionado_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "OrcamentoComissionado_orcamentoId_idx" ON "OrcamentoComissionado"("orcamentoId");

-- CreateIndex
CREATE INDEX "Orcamento_atendenteId_idx" ON "Orcamento"("atendenteId");

-- CreateIndex
CREATE INDEX "Orcamento_enderecoEntregaId_idx" ON "Orcamento"("enderecoEntregaId");

-- AddForeignKey
ALTER TABLE "Orcamento" ADD CONSTRAINT "Orcamento_atendenteId_fkey" FOREIGN KEY ("atendenteId") REFERENCES "Funcionario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Orcamento" ADD CONSTRAINT "Orcamento_enderecoEntregaId_fkey" FOREIGN KEY ("enderecoEntregaId") REFERENCES "ClienteEndereco"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrcamentoComissionado" ADD CONSTRAINT "OrcamentoComissionado_orcamentoId_fkey" FOREIGN KEY ("orcamentoId") REFERENCES "Orcamento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrcamentoComissionado" ADD CONSTRAINT "OrcamentoComissionado_funcionarioId_fkey" FOREIGN KEY ("funcionarioId") REFERENCES "Funcionario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

