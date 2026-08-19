-- AlterTable
ALTER TABLE "ConfiguracaoPrecificacao" ADD COLUMN     "tarifaFinanceiraPercentual" DOUBLE PRECISION NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Orcamento" ADD COLUMN     "tarifaFinanceiraPercentual" DOUBLE PRECISION NOT NULL DEFAULT 0;

