-- Dá identidade real às conversas e mensagens do WhatsApp.
--
-- A ORDEM DESTE ARQUIVO É OBRIGATÓRIA: as colunas precisam existir, depois o backfill precisa
-- preencher identificadorExterno, e SÓ ENTÃO o índice único pode ser criado. Criar o índice
-- antes do backfill funcionaria por acaso (todas as linhas seriam NULL, que não colidem), mas
-- deixaria o banco num estado em que o backfill poderia falhar pela metade. Backfill primeiro.

-- CreateEnum
CREATE TYPE "TipoConversa" AS ENUM ('INDIVIDUAL', 'GRUPO');

-- AlterTable
ALTER TABLE "ConfiguracaoWhatsApp" ADD COLUMN     "assinaturaAtiva" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Conversa" ADD COLUMN     "nomeContato" TEXT,
ADD COLUMN     "tipo" "TipoConversa" NOT NULL DEFAULT 'INDIVIDUAL';

-- AlterTable
ALTER TABLE "Funcionario" ADD COLUMN     "assinatura" TEXT;

-- AlterTable
ALTER TABLE "Mensagem" ADD COLUMN     "autorFuncionarioId" TEXT,
ADD COLUMN     "idExterno" TEXT;

-- AlterTable
ALTER TABLE "Orcamento" ADD COLUMN     "conversaId" TEXT;

-- ============ BACKFILL ============

-- Grupos: o JID foi corrompido por normalizarTelefoneBR, que prefixou "55" num identificador
-- que nunca foi telefone. Todos os registros existentes são do formato moderno (20 dígitos =
-- "55" + JID de 18 começando em 1203630), então tirar os dois primeiros caracteres devolve o
-- JID original. O telefone vai a NULL porque grupo não tem telefone — e deixar o valor
-- corrompido faria o envio tentar entregar a um número inexistente.
UPDATE "Conversa"
SET "tipo" = 'GRUPO',
    "identificadorExterno" = substring("telefone" from 3) || '@g.us',
    "telefone" = NULL
WHERE "telefone" LIKE '55120363%';

-- Individuais: monta o JID a partir do telefone já normalizado.
UPDATE "Conversa"
SET "identificadorExterno" = "telefone" || '@s.whatsapp.net'
WHERE "telefone" IS NOT NULL AND "identificadorExterno" IS NULL;

-- Promove o pushName (que já era gravado em cada Mensagem de entrada e nunca era usado para
-- identificar a conversa) para nomeContato, pegando o mais recente de cada conversa.
-- Só para INDIVIDUAL: em grupo o autorNome é o nome de quem falou, não o nome do grupo —
-- usá-lo batizaria o grupo com o nome do último participante que escreveu.
UPDATE "Conversa" c
SET "nomeContato" = ultima."autorNome"
FROM (
  SELECT DISTINCT ON (m."conversaId") m."conversaId", m."autorNome"
  FROM "Mensagem" m
  WHERE m."direcao" = 'ENTRADA' AND m."autorNome" IS NOT NULL AND m."autorNome" <> ''
  ORDER BY m."conversaId", m."enviadaEm" DESC
) ultima
WHERE c.id = ultima."conversaId"
  AND c."tipo" = 'INDIVIDUAL'
  AND c."nomeContato" IS NULL;

-- ============ RESTRIÇÕES (depois do backfill) ============

-- CreateIndex
CREATE UNIQUE INDEX "Conversa_empresaId_identificadorExterno_key" ON "Conversa"("empresaId", "identificadorExterno");

-- CreateIndex
CREATE UNIQUE INDEX "Mensagem_conversaId_idExterno_key" ON "Mensagem"("conversaId", "idExterno");

-- AddForeignKey
ALTER TABLE "Orcamento" ADD CONSTRAINT "Orcamento_conversaId_fkey" FOREIGN KEY ("conversaId") REFERENCES "Conversa"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Mensagem" ADD CONSTRAINT "Mensagem_autorFuncionarioId_fkey" FOREIGN KEY ("autorFuncionarioId") REFERENCES "Funcionario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
