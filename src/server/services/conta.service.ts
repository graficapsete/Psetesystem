import { prisma } from "@/lib/prisma";
import { hashPassword, verifyPassword } from "@/lib/auth/password";

/** Troca a própria senha — exige confirmar a senha atual primeiro. */
export async function alterarSenhaPropria(usuarioId: string, senhaAtual: string, novaSenha: string) {
  const usuario = await prisma.usuario.findUnique({ where: { id: usuarioId } });
  if (!usuario) throw new Error("Usuário não encontrado");

  const confere = await verifyPassword(senhaAtual, usuario.senhaHash);
  if (!confere) throw new Error("Senha atual incorreta");

  await prisma.usuario.update({ where: { id: usuarioId }, data: { senhaHash: await hashPassword(novaSenha) } });
}
