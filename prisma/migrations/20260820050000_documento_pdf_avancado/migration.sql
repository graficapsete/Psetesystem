-- AlterTable
ALTER TABLE "ConfiguracaoDocumentoPdf" ADD COLUMN     "imagemFundoArmazenado" TEXT,
ADD COLUMN     "imagemFundoMimeType" TEXT,
ADD COLUMN     "imagemFundoNome" TEXT,
ADD COLUMN     "mostrarValoresPadrao" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "tamanhoTexto" TEXT NOT NULL DEFAULT 'MEDIO',
ADD COLUMN     "textoCabecalho" TEXT;

