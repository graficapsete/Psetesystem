import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import { hashPassword } from "../src/lib/auth/password";
import { createEmpresa } from "../src/server/services/empresas.service";

async function main() {
  const emailAdmin = "admin@sistemapsete.com.br";
  const senhaAdmin = "admin123";

  let usuarioAdmin = await prisma.usuario.findUnique({ where: { email: emailAdmin } });
  if (!usuarioAdmin) {
    usuarioAdmin = await prisma.usuario.create({
      data: {
        nome: "Administrador",
        email: emailAdmin,
        senhaHash: await hashPassword(senhaAdmin),
      },
    });
    console.log(`Usuário admin criado: ${emailAdmin} / ${senhaAdmin}`);
  } else {
    console.log("Usuário admin já existia, reaproveitando.");
  }

  const empresaExistente = await prisma.empresa.findUnique({ where: { cnpj: "12345678000190" } });
  let empresa = empresaExistente;
  if (!empresa) {
    empresa = await createEmpresa(
      {
        razaoSocial: "Comunicação Visual Exemplo Ltda",
        nomeFantasia: "Exemplo Comunicação Visual",
        cnpj: "12345678000190",
        email: "contato@exemplo.com.br",
        telefone: "(11) 99999-0000",
        endereco: "Rua das Impressoras, 100 - São Paulo/SP",
      },
      usuarioAdmin.id,
    );
    console.log(`Empresa criada: ${empresa.nomeFantasia} (${empresa.cnpj})`);
  } else {
    console.log("Empresa exemplo já existia, reaproveitando.");
  }

  const funcionarioAdmin = await prisma.funcionario.findUnique({ where: { usuarioId: usuarioAdmin.id } });
  if (!funcionarioAdmin) {
    await prisma.funcionario.create({
      data: {
        empresaId: empresa.id,
        usuarioId: usuarioAdmin.id,
        nome: usuarioAdmin.nome,
        cargo: "Administrador",
      },
    });
  }

  console.log("\nSeed concluído. Login:");
  console.log(`  E-mail: ${emailAdmin}`);
  console.log(`  Senha:  ${senhaAdmin}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
