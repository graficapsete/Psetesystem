-- AlterTable
ALTER TABLE "Orcamento" ADD COLUMN     "formaPagamentoId" TEXT;

-- CreateTable
CREATE TABLE "FormaPagamento" (
    "id" TEXT NOT NULL,
    "empresaId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "numeroParcelasPadrao" INTEGER NOT NULL DEFAULT 1,
    "intervaloDiasParcelas" INTEGER NOT NULL DEFAULT 30,
    "prazoPrimeiroVencimentoDias" INTEGER NOT NULL DEFAULT 30,
    "tarifaFinanceiraPercentual" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FormaPagamento_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FormaPagamento_empresaId_idx" ON "FormaPagamento"("empresaId");

-- CreateIndex
CREATE UNIQUE INDEX "FormaPagamento_empresaId_nome_key" ON "FormaPagamento"("empresaId", "nome");

-- AddForeignKey
ALTER TABLE "Orcamento" ADD CONSTRAINT "Orcamento_formaPagamentoId_fkey" FOREIGN KEY ("formaPagamentoId") REFERENCES "FormaPagamento"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FormaPagamento" ADD CONSTRAINT "FormaPagamento_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE CASCADE ON UPDATE CASCADE;

