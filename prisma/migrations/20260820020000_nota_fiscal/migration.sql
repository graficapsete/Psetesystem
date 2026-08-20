-- CreateTable
CREATE TABLE "NotaFiscal" (
    "id" TEXT NOT NULL,
    "empresaId" TEXT NOT NULL,
    "orcamentoId" TEXT,
    "contaReceberId" TEXT,
    "tipo" TEXT NOT NULL,
    "numero" TEXT NOT NULL,
    "serie" TEXT,
    "chaveAcesso" TEXT,
    "valorCentavos" INTEGER NOT NULL,
    "dataEmissao" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'EMITIDA',
    "observacoes" TEXT,
    "nomeArquivo" TEXT,
    "nomeArmazenado" TEXT,
    "mimeType" TEXT,
    "tamanhoBytes" INTEGER,
    "criadoPorId" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NotaFiscal_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "NotaFiscal_empresaId_criadoEm_idx" ON "NotaFiscal"("empresaId", "criadoEm");

-- CreateIndex
CREATE INDEX "NotaFiscal_orcamentoId_idx" ON "NotaFiscal"("orcamentoId");

-- CreateIndex
CREATE INDEX "NotaFiscal_contaReceberId_idx" ON "NotaFiscal"("contaReceberId");

-- AddForeignKey
ALTER TABLE "NotaFiscal" ADD CONSTRAINT "NotaFiscal_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NotaFiscal" ADD CONSTRAINT "NotaFiscal_orcamentoId_fkey" FOREIGN KEY ("orcamentoId") REFERENCES "Orcamento"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NotaFiscal" ADD CONSTRAINT "NotaFiscal_contaReceberId_fkey" FOREIGN KEY ("contaReceberId") REFERENCES "ContaReceber"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NotaFiscal" ADD CONSTRAINT "NotaFiscal_criadoPorId_fkey" FOREIGN KEY ("criadoPorId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

