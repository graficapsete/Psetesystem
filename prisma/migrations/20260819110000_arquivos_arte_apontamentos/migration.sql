-- AlterTable
ALTER TABLE "OrdemProducaoEtapa" ADD COLUMN     "tempoPlanejadoMinutos" INTEGER;

-- CreateTable
CREATE TABLE "ApontamentoProducao" (
    "id" TEXT NOT NULL,
    "etapaId" TEXT NOT NULL,
    "funcionarioId" TEXT,
    "inicio" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fim" TIMESTAMP(3),

    CONSTRAINT "ApontamentoProducao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ArquivoArte" (
    "id" TEXT NOT NULL,
    "ordemProducaoId" TEXT NOT NULL,
    "nomeArquivo" TEXT NOT NULL,
    "nomeArmazenado" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "tamanhoBytes" INTEGER NOT NULL,
    "enviadoPorId" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ArquivoArte_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ApontamentoProducao_etapaId_idx" ON "ApontamentoProducao"("etapaId");

-- CreateIndex
CREATE INDEX "ArquivoArte_ordemProducaoId_idx" ON "ArquivoArte"("ordemProducaoId");

-- AddForeignKey
ALTER TABLE "ApontamentoProducao" ADD CONSTRAINT "ApontamentoProducao_etapaId_fkey" FOREIGN KEY ("etapaId") REFERENCES "OrdemProducaoEtapa"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApontamentoProducao" ADD CONSTRAINT "ApontamentoProducao_funcionarioId_fkey" FOREIGN KEY ("funcionarioId") REFERENCES "Funcionario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ArquivoArte" ADD CONSTRAINT "ArquivoArte_ordemProducaoId_fkey" FOREIGN KEY ("ordemProducaoId") REFERENCES "OrdemProducao"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ArquivoArte" ADD CONSTRAINT "ArquivoArte_enviadoPorId_fkey" FOREIGN KEY ("enviadoPorId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

