import "server-only";
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "crypto";

// Cifra em repouso para credenciais sensíveis (ex.: API key da OpenAI) armazenadas no banco.
// Reaproveita SESSION_SECRET em vez de introduzir um segredo novo — a chave de cifragem é
// derivada dele via scrypt, então nunca fica igual ao valor usado para assinar o JWT de sessão.

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;
const SALT = "sistema-psete-crypto-v1";

function getChave(): Buffer {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error("SESSION_SECRET não configurado no .env");
  }
  return scryptSync(secret, SALT, 32);
}

/** Cifra um texto em claro. Retorna string no formato "iv:authTag:cipherText" (tudo em hex). */
export function cifrar(texto: string): string {
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, getChave(), iv);
  const cifrado = Buffer.concat([cipher.update(texto, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${authTag.toString("hex")}:${cifrado.toString("hex")}`;
}

/** Decifra um valor gerado por cifrar(). Lança erro se o formato ou a tag de autenticação forem inválidos. */
export function decifrar(valorCifrado: string): string {
  const partes = valorCifrado.split(":");
  if (partes.length !== 3) {
    throw new Error("Valor cifrado em formato inválido");
  }
  const [ivHex, authTagHex, cifradoHex] = partes;
  const decipher = createDecipheriv(ALGORITHM, getChave(), Buffer.from(ivHex, "hex"));
  decipher.setAuthTag(Buffer.from(authTagHex, "hex"));
  const decifrado = Buffer.concat([
    decipher.update(Buffer.from(cifradoHex, "hex")),
    decipher.final(),
  ]);
  return decifrado.toString("utf8");
}
