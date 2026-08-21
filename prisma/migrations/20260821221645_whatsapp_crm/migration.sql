
-- AlterTable
ALTER TABLE "Conversa" ADD COLUMN     "atualizadaEm" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "clienteId" TEXT,
ADD COLUMN     "empresaId" TEXT NOT NULL,
ADD COLUMN     "leadId" TEXT,
ADD COLUMN     "naoLidas" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "telefone" TEXT;

-- AlterTable
ALTER TABLE "Mensagem" ADD COLUMN     "autorNome" TEXT;

-- CreateTable
CREATE TABLE "ConfiguracaoWhatsApp" (
    "id" TEXT NOT NULL,
    "empresaId" TEXT NOT NULL,
    "evolutionApiUrl" TEXT,
    "evolutionApiKey" TEXT,
    "instanceName" TEXT,
    "numeroConectado" TEXT,
    "status" TEXT NOT NULL DEFAULT 'DESCONECTADO',
    "webhookToken" TEXT NOT NULL,
    "chatbotAtivo" BOOLEAN NOT NULL DEFAULT false,
    "horarioAtendimentoInicio" TEXT,
    "horarioAtendimentoFim" TEXT,
    "mensagemForaHorario" TEXT,
    "mensagemBoasVindas" TEXT,
    "automacaoOrcamentoEnviadoAtiva" BOOLEAN NOT NULL DEFAULT false,
    "automacaoOrcamentoEnviadoTexto" TEXT,
    "automacaoOrcamentoAprovadoAtiva" BOOLEAN NOT NULL DEFAULT false,
    "automacaoOrcamentoAprovadoTexto" TEXT,
    "automacaoOpConcluidaAtiva" BOOLEAN NOT NULL DEFAULT false,
    "automacaoOpConcluidaTexto" TEXT,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ConfiguracaoWhatsApp_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RegraChatbotWhatsApp" (
    "id" TEXT NOT NULL,
    "configuracaoId" TEXT NOT NULL,
    "palavraChave" TEXT NOT NULL,
    "resposta" TEXT NOT NULL,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "ativo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "RegraChatbotWhatsApp_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ConfiguracaoWhatsApp_empresaId_key" ON "ConfiguracaoWhatsApp"("empresaId");

-- CreateIndex
CREATE UNIQUE INDEX "ConfiguracaoWhatsApp_webhookToken_key" ON "ConfiguracaoWhatsApp"("webhookToken");

-- CreateIndex
CREATE INDEX "RegraChatbotWhatsApp_configuracaoId_idx" ON "RegraChatbotWhatsApp"("configuracaoId");

-- CreateIndex
CREATE INDEX "Conversa_empresaId_atualizadaEm_idx" ON "Conversa"("empresaId", "atualizadaEm");

-- CreateIndex
CREATE INDEX "Conversa_empresaId_telefone_idx" ON "Conversa"("empresaId", "telefone");

-- AddForeignKey
ALTER TABLE "Conversa" ADD CONSTRAINT "Conversa_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Conversa" ADD CONSTRAINT "Conversa_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Conversa" ADD CONSTRAINT "Conversa_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConfiguracaoWhatsApp" ADD CONSTRAINT "ConfiguracaoWhatsApp_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RegraChatbotWhatsApp" ADD CONSTRAINT "RegraChatbotWhatsApp_configuracaoId_fkey" FOREIGN KEY ("configuracaoId") REFERENCES "ConfiguracaoWhatsApp"("id") ON DELETE CASCADE ON UPDATE CASCADE;

