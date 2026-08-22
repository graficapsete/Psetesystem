-- CreateTable
CREATE TABLE "ConfiguracaoIA" (
    "id" TEXT NOT NULL,
    "empresaId" TEXT NOT NULL,
    "openaiApiKeyCifrada" TEXT,
    "modelo" TEXT NOT NULL DEFAULT 'gpt-4o-mini',
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ConfiguracaoIA_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ConfiguracaoIA_empresaId_key" ON "ConfiguracaoIA"("empresaId");

-- AddForeignKey
ALTER TABLE "ConfiguracaoIA" ADD CONSTRAINT "ConfiguracaoIA_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE CASCADE ON UPDATE CASCADE;

