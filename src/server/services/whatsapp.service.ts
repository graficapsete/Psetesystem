import { prisma } from "@/lib/prisma";
import { normalizarTelefoneBR } from "@/lib/utils";
import type { ConfiguracaoWhatsAppInput, RegraChatbotInput, IniciarConversaInput } from "@/lib/validators/whatsapp.schema";
import {
  criarInstancia,
  obterQrCode,
  verificarStatusConexao,
  configurarWebhook,
  enviarTexto,
  enviarMedia,
  baixarMidiaPorId,
  buscarNomeGrupo,
  type EvolutionApiConfig,
} from "./evolution-api.service";
import { uploadMidiaConversa, salvarMidiaRecebida, type MetadataMidia } from "./conversa-midia.service";
import { lerArquivo } from "./storage.service";


export async function getConfiguracaoWhatsApp(empresaId: string) {
  const existente = await prisma.configuracaoWhatsApp.findUnique({
    where: { empresaId },
    include: { regrasChatbot: { orderBy: { ordem: "asc" } } },
  });
  if (existente) return existente;
  return prisma.configuracaoWhatsApp.create({
    data: { empresaId },
    include: { regrasChatbot: { orderBy: { ordem: "asc" } } },
  });
}

export async function atualizarConfiguracaoWhatsApp(empresaId: string, data: ConfiguracaoWhatsAppInput) {
  await getConfiguracaoWhatsApp(empresaId);
  return prisma.configuracaoWhatsApp.update({
    where: { empresaId },
    data: {
      evolutionApiUrl: data.evolutionApiUrl || null,
      evolutionApiKey: data.evolutionApiKey || null,
      instanceName: data.instanceName || null,
      chatbotAtivo: data.chatbotAtivo,
      horarioAtendimentoInicio: data.horarioAtendimentoInicio || null,
      horarioAtendimentoFim: data.horarioAtendimentoFim || null,
      mensagemForaHorario: data.mensagemForaHorario || null,
      mensagemBoasVindas: data.mensagemBoasVindas || null,
      automacaoOrcamentoEnviadoAtiva: data.automacaoOrcamentoEnviadoAtiva,
      automacaoOrcamentoEnviadoTexto: data.automacaoOrcamentoEnviadoTexto || null,
      automacaoOrcamentoAprovadoAtiva: data.automacaoOrcamentoAprovadoAtiva,
      automacaoOrcamentoAprovadoTexto: data.automacaoOrcamentoAprovadoTexto || null,
      automacaoOpConcluidaAtiva: data.automacaoOpConcluidaAtiva,
      automacaoOpConcluidaTexto: data.automacaoOpConcluidaTexto || null,
    },
    include: { regrasChatbot: { orderBy: { ordem: "asc" } } },
  });
}

function paraEvolutionConfig(config: {
  evolutionApiUrl: string | null;
  evolutionApiKey: string | null;
  instanceName: string | null;
}): EvolutionApiConfig | null {
  if (!config.evolutionApiUrl || !config.evolutionApiKey || !config.instanceName) return null;
  return { url: config.evolutionApiUrl, apiKey: config.evolutionApiKey, instanceName: config.instanceName };
}

/**
 * Cria/conecta a instância na Evolution API e configura o webhook de entrada
 * apontando para esta aplicação — webhookUrl vem do request que chamou (host
 * atual), já que não há um domínio fixo configurado no projeto.
 */
export async function conectarWhatsApp(empresaId: string, webhookUrl: string) {
  const config = await getConfiguracaoWhatsApp(empresaId);
  const evolutionConfig = paraEvolutionConfig(config);
  if (!evolutionConfig) {
    throw new Error("Preencha a URL, a API key e o nome da instância antes de conectar.");
  }

  await prisma.configuracaoWhatsApp.update({ where: { empresaId }, data: { status: "CONECTANDO" } });

  await criarInstancia(evolutionConfig);
  await configurarWebhook(evolutionConfig, webhookUrl);
  const qr = await obterQrCode(evolutionConfig);
  if (!qr.success) {
    await prisma.configuracaoWhatsApp.update({ where: { empresaId }, data: { status: "DESCONECTADO" } });
    throw new Error(qr.error ?? "Não foi possível obter o QR code da Evolution API");
  }

  return qr.data;
}

/** Busca um QR code novo (o anterior expira em segundos) — chamado ao clicar em "Conectar" e depois via polling enquanto a tela aguarda o escaneamento. */
export async function atualizarQrCode(empresaId: string) {
  const config = await getConfiguracaoWhatsApp(empresaId);
  const evolutionConfig = paraEvolutionConfig(config);
  if (!evolutionConfig) {
    throw new Error("Preencha a URL, a API key e o nome da instância antes de conectar.");
  }

  const qr = await obterQrCode(evolutionConfig);
  if (!qr.success) throw new Error(qr.error ?? "Não foi possível obter o QR code da Evolution API");
  return qr.data;
}

/** Consulta o status real na Evolution API e sincroniza no banco — chamado ao abrir a tela de configuração e via polling enquanto aguarda o escaneamento do QR code. */
export async function atualizarStatusConexao(empresaId: string) {
  const config = await getConfiguracaoWhatsApp(empresaId);
  const evolutionConfig = paraEvolutionConfig(config);
  if (!evolutionConfig) return config;

  const resultado = await verificarStatusConexao(evolutionConfig);
  if (!resultado.success || !resultado.data) return config;

  const status = resultado.data.estado === "open" ? "CONECTADO" : resultado.data.estado === "connecting" ? "CONECTANDO" : "DESCONECTADO";
  return prisma.configuracaoWhatsApp.update({
    where: { empresaId },
    data: { status, numeroConectado: resultado.data.numero ?? config.numeroConectado },
    include: { regrasChatbot: { orderBy: { ordem: "asc" } } },
  });
}

export async function addRegraChatbot(empresaId: string, data: RegraChatbotInput) {
  const config = await getConfiguracaoWhatsApp(empresaId);
  return prisma.regraChatbotWhatsApp.create({
    data: {
      configuracaoId: config.id,
      palavraChave: data.palavraChave,
      resposta: data.resposta,
      ordem: data.ordem ?? 0,
    },
  });
}

export async function removeRegraChatbot(empresaId: string, regraId: string) {
  const config = await getConfiguracaoWhatsApp(empresaId);
  return prisma.regraChatbotWhatsApp.delete({ where: { id: regraId, configuracaoId: config.id } });
}

// ============ CONVERSAS E MENSAGENS ============

export function listConversas(empresaId: string) {
  return prisma.conversa.findMany({
    where: { empresaId },
    include: {
      cliente: { select: { nome: true } },
      lead: { select: { nome: true } },
      atendidoPor: { select: { id: true, nome: true } },
      mensagens: { orderBy: { enviadaEm: "desc" }, take: 1 },
    },
    orderBy: { atualizadaEm: "desc" },
  });
}

export function getConversa(empresaId: string, id: string) {
  return prisma.conversa.findFirst({
    where: { id, empresaId },
    include: {
      cliente: { select: { id: true, nome: true } },
      lead: { select: { id: true, nome: true } },
      atendidoPor: { select: { id: true, nome: true } },
      mensagens: { orderBy: { enviadaEm: "asc" } },
    },
  });
}

export async function marcarConversaLida(empresaId: string, id: string) {
  const conversa = await prisma.conversa.findFirst({ where: { id, empresaId } });
  if (!conversa) throw new Error("Conversa não encontrada");
  return prisma.conversa.update({ where: { id }, data: { naoLidas: 0 } });
}

/**
 * Atribui a conversa ao funcionário informado — só funciona se ela ainda não tiver dono.
 * Update condicional (updateMany + checagem de count) em vez de findFirst+update: evita que
 * dois vendedores clicando "Assumir" ao mesmo tempo os dois "ganhem" a mesma conversa —
 * o servidor sempre resolve a corrida de forma determinística, o segundo a chegar recebe erro.
 */
export async function assumirConversa(empresaId: string, id: string, funcionarioId: string) {
  const conversa = await prisma.conversa.findFirst({ where: { id, empresaId } });
  if (!conversa) throw new Error("Conversa não encontrada");

  const resultado = await prisma.conversa.updateMany({
    where: { id, empresaId, atendidoPorId: null },
    data: { atendidoPorId: funcionarioId },
  });
  if (resultado.count === 0) {
    throw new Error("Esta conversa já foi assumida por outro atendente");
  }

  return getConversa(empresaId, id);
}

/**
 * Transfere a conversa para outro funcionário (ou devolve para a fila, se novoFuncionarioId
 * for null). Diferente de assumirConversa: aqui já sabemos quem é o dono atual, então não
 * precisa da trava atômica — só valida que quem está pedindo tem permissão pra isso.
 */
export async function transferirConversa(
  empresaId: string,
  id: string,
  novoFuncionarioId: string | null,
  quemPedeFuncionarioId: string | null,
  ehAdmin: boolean,
) {
  const conversa = await prisma.conversa.findFirst({ where: { id, empresaId } });
  if (!conversa) throw new Error("Conversa não encontrada");
  if (!ehAdmin && conversa.atendidoPorId !== quemPedeFuncionarioId) {
    throw new Error("Só o atendente atual ou um administrador pode transferir esta conversa");
  }

  await prisma.conversa.update({ where: { id }, data: { atendidoPorId: novoFuncionarioId } });
  return getConversa(empresaId, id);
}

async function encontrarClientePorTelefone(empresaId: string, telefoneNormalizado: string) {
  const candidatos = await prisma.cliente.findMany({
    where: { empresaId, OR: [{ telefone: { not: null } }, { celular: { not: null } }] },
    select: { id: true, telefone: true, celular: true },
  });
  return candidatos.find(
    (c) =>
      (c.telefone && normalizarTelefoneBR(c.telefone) === telefoneNormalizado) ||
      (c.celular && normalizarTelefoneBR(c.celular) === telefoneNormalizado),
  );
}

async function encontrarLeadPorTelefone(empresaId: string, telefoneNormalizado: string) {
  const candidatos = await prisma.lead.findMany({
    where: { empresaId, telefone: { not: null } },
    select: { id: true, telefone: true },
  });
  return candidatos.find((l) => l.telefone && normalizarTelefoneBR(l.telefone) === telefoneNormalizado);
}

/**
 * Quem está enviando, quando o envio parte de uma pessoa pelo sistema. Ausente em mensagem
 * de chatbot/automação — é essa ausência que distingue robô de gente, tanto para a assinatura
 * quanto para o registro de autoria.
 */
export interface AutorEnvio {
  funcionarioId: string;
  /** Nome exibido na bolha da mensagem. */
  nome: string;
  /** Como assina no fim da mensagem (Funcionario.assinatura ou o primeiro nome). */
  assinatura: string;
}

/** Identidade de uma conversa do WhatsApp, extraída do JID pelo webhook. */
export interface IdentidadeConversa {
  /** JID cru: `5511999999999@s.whatsapp.net` ou `120363...@g.us`. */
  jid: string;
  tipo: "INDIVIDUAL" | "GRUPO";
  /** Só dígitos, com DDI. Null em grupo — o identificador de um grupo não é telefone. */
  telefone: string | null;
  /** Em grupo, o JID de quem falou. */
  participante: string | null;
}

/**
 * Monta o autor do envio a partir do usuário logado. Devolve null quando o usuário não está
 * vinculado a um funcionário — nesse caso a mensagem sai sem assinatura e sem atribuição,
 * em vez de falhar.
 */
export async function autorDoUsuario(empresaId: string, usuarioId: string): Promise<AutorEnvio | null> {
  const funcionario = await prisma.funcionario.findFirst({
    where: { empresaId, usuarioId },
    select: { id: true, nome: true, assinatura: true },
  });
  if (!funcionario) return null;
  return {
    funcionarioId: funcionario.id,
    nome: funcionario.nome,
    // Sem assinatura configurada, usa o primeiro nome — "— Rodrigo" lê melhor que o nome completo.
    assinatura: funcionario.assinatura?.trim() || funcionario.nome.trim().split(/\s+/)[0],
  };
}

/** Monta a identidade a partir de um telefone digitado por uma pessoa (fluxo manual). */
export function identidadeDeTelefone(telefone: string): IdentidadeConversa | null {
  const normalizado = normalizarTelefoneBR(telefone);
  if (!normalizado) return null;
  return {
    jid: `${normalizado}@s.whatsapp.net`,
    tipo: "INDIVIDUAL",
    telefone: normalizado,
    participante: null,
  };
}

/**
 * Encontra ou cria a conversa pelo JID, de forma atômica.
 *
 * Antes eram três read-then-create diferentes (aqui, em iniciarConversa e via automação),
 * todas passíveis de criar conversa duplicada quando duas mensagens chegavam ao mesmo tempo
 * — o que é comum (cliente manda texto e foto juntos). O upsert sobre a chave única
 * [empresaId, identificadorExterno] resolve no banco, não na aplicação.
 */
async function encontrarOuCriarConversa(
  empresaId: string,
  identidade: IdentidadeConversa,
  extras?: { clienteId?: string | null; leadId?: string | null; nomeContato?: string | null },
) {
  const existente = await prisma.conversa.findUnique({
    where: { empresaId_identificadorExterno: { empresaId, identificadorExterno: identidade.jid } },
  });
  if (existente) return existente;

  // Só vale procurar Cliente/Lead por telefone em conversa individual — grupo não tem telefone.
  const [cliente, lead] =
    identidade.tipo === "INDIVIDUAL" && identidade.telefone
      ? await Promise.all([
          encontrarClientePorTelefone(empresaId, identidade.telefone),
          encontrarLeadPorTelefone(empresaId, identidade.telefone),
        ])
      : [undefined, undefined];

  return prisma.conversa.upsert({
    where: { empresaId_identificadorExterno: { empresaId, identificadorExterno: identidade.jid } },
    // Se outra requisição criou a conversa entre o findUnique e o upsert, cai aqui e não
    // duplica. Update vazio de propósito: quem já existe não é sobrescrito.
    update: {},
    create: {
      empresaId,
      identificadorExterno: identidade.jid,
      tipo: identidade.tipo,
      telefone: identidade.telefone,
      nomeContato: extras?.nomeContato ?? null,
      canal: "WHATSAPP",
      clienteId: extras?.clienteId ?? cliente?.id ?? null,
      leadId: extras?.leadId ?? lead?.id ?? null,
    },
  });
}

/** Para onde a Evolution API deve enviar: grupo usa o JID, contato individual usa o telefone. */
function destinatarioDe(conversa: { tipo: string; telefone: string | null; identificadorExterno: string | null }): string {
  if (conversa.tipo === "GRUPO") {
    if (!conversa.identificadorExterno) throw new Error("Esta conversa de grupo não tem identificador");
    return conversa.identificadorExterno;
  }
  if (!conversa.telefone) throw new Error("Esta conversa não tem telefone associado");
  return conversa.telefone;
}

export async function iniciarConversa(empresaId: string, data: IniciarConversaInput) {
  const identidade = identidadeDeTelefone(data.telefone);
  if (!identidade) throw new Error("Telefone inválido");

  // Passa pela mesma função do webhook: elimina a corrida que existia aqui e ganha de brinde
  // o vínculo automático com Cliente/Lead, que este caminho não fazia.
  const conversa = await encontrarOuCriarConversa(empresaId, identidade, {
    clienteId: data.clienteId || null,
    leadId: data.leadId || null,
  });

  if (data.textoInicial) {
    await enviarMensagem(empresaId, conversa.id, data.textoInicial);
  }
  return conversa;
}

/**
 * Envia uma mensagem de saída pela Evolution API e grava no histórico — usado tanto pelo
 * envio manual quanto pelas automações/chatbot. Quando opts.interna é true, é uma nota
 * visível só para a equipe: a checagem vem ANTES de qualquer chamada à Evolution API, então
 * uma nota interna nunca é entregue ao cliente.
 */
export async function enviarMensagem(
  empresaId: string,
  conversaId: string,
  texto: string,
  opts?: { interna?: boolean; autor?: AutorEnvio },
) {
  const conversa = await prisma.conversa.findFirst({ where: { id: conversaId, empresaId } });
  if (!conversa) throw new Error("Conversa não encontrada");

  if (opts?.interna) {
    await prisma.mensagem.create({
      data: {
        conversaId,
        direcao: "SAIDA",
        conteudo: texto,
        interna: true,
        autorNome: opts.autor?.nome ?? null,
        autorFuncionarioId: opts.autor?.funcionarioId ?? null,
      },
    });
    await prisma.conversa.update({ where: { id: conversaId }, data: { atualizadaEm: new Date() } });
    return { ok: true };
  }

  const config = await getConfiguracaoWhatsApp(empresaId);
  const evolutionConfig = paraEvolutionConfig(config);
  if (!evolutionConfig) throw new Error("WhatsApp não está configurado para esta empresa");

  // Só assina quando quem enviou é gente. Chatbot e automações chamam esta mesma função sem
  // autor, e assinar uma resposta automática com o nome de um vendedor seria mentira.
  const textoFinal = opts?.autor && config.assinaturaAtiva ? `${texto}\n\n— ${opts.autor.assinatura}` : texto;

  const resultado = await enviarTexto(evolutionConfig, destinatarioDe(conversa), textoFinal);

  await prisma.mensagem.create({
    data: {
      conversaId,
      // Id devolvido pela Evolution API: é o que faz o eco desta mensagem (que volta pelo
      // webhook como fromMe) ser descartado pela chave única em vez de duplicar.
      idExterno: resultado.data?.id ?? null,
      direcao: "SAIDA",
      conteudo: textoFinal,
      autorNome: opts?.autor?.nome ?? null,
      autorFuncionarioId: opts?.autor?.funcionarioId ?? null,
      statusEnvio: resultado.success ? "ENVIADA" : "FALHA",
    },
  });
  await prisma.conversa.update({ where: { id: conversaId }, data: { atualizadaEm: new Date() } });

  if (!resultado.success) throw new Error(resultado.error ?? "Falha ao enviar mensagem pelo WhatsApp");
  return { ok: true };
}

/**
 * Envia uma mídia (imagem/documento/áudio/vídeo) já armazenada (ver uploadMidiaConversa —
 * pode estar no Google Drive ou em disco) pela Evolution API e grava a Mensagem com os
 * campos midia*. Função irmã de enviarMensagem em vez de um parâmetro a mais nela —
 * enviarMensagem é chamada em 4 lugares diferentes (iniciarConversa, processarChatbot,
 * dispararAutomacao, rota de mensagens) e mudar sua assinatura arriscaria regressão nesses
 * fluxos de automação já em produção.
 */
export async function enviarMensagemComMidia(
  empresaId: string,
  conversaId: string,
  midia: MetadataMidia,
  legenda?: string,
) {
  const conversa = await prisma.conversa.findFirst({ where: { id: conversaId, empresaId } });
  if (!conversa) throw new Error("Conversa não encontrada");

  const config = await getConfiguracaoWhatsApp(empresaId);
  const evolutionConfig = paraEvolutionConfig(config);
  if (!evolutionConfig) throw new Error("WhatsApp não está configurado para esta empresa");

  const buffer = await lerArquivo(empresaId, {
    caminhoRelativo: midia.caminhoRelativo,
    driveFileId: midia.driveFileId,
  });
  const resultado = await enviarMedia(evolutionConfig, destinatarioDe(conversa), {
    base64: buffer.toString("base64"),
    mimetype: midia.mimeType,
    tipo: midia.tipo,
    nomeArquivo: midia.nomeArquivo,
    legenda,
  });

  await prisma.mensagem.create({
    data: {
      conversaId,
      idExterno: resultado.data?.id ?? null,
      direcao: "SAIDA",
      conteudo: legenda ?? "",
      midiaUrl: midia.caminhoRelativo,
      midiaDriveFileId: midia.driveFileId,
      midiaTipo: midia.tipo,
      midiaNomeArquivo: midia.nomeArquivo,
      midiaMimeType: midia.mimeType,
      midiaTamanhoBytes: midia.tamanhoBytes,
      statusEnvio: resultado.success ? "ENVIADA" : "FALHA",
    },
  });
  await prisma.conversa.update({ where: { id: conversaId }, data: { atualizadaEm: new Date() } });

  if (!resultado.success) throw new Error(resultado.error ?? "Falha ao enviar mídia pelo WhatsApp");
  return { ok: true };
}

/** Faz o upload da mídia (disco) e já envia pela Evolution API — usado pela rota de anexo. */
export async function enviarMidiaAnexada(empresaId: string, conversaId: string, file: File, legenda?: string) {
  const metadata = await uploadMidiaConversa(empresaId, conversaId, file);
  return enviarMensagemComMidia(empresaId, conversaId, metadata, legenda);
}

/**
 * Vincula a conversa a um cliente já cadastrado.
 *
 * Além do vínculo em si, preenche Lead.clienteId quando a conversa veio de um lead — campo
 * que existe no schema desde sempre e nunca era escrito por ninguém, o que deixava a seção
 * "Funil de vendas" do painel lateral permanentemente vazia para conversa de cliente.
 */
export async function vincularClienteAConversa(empresaId: string, conversaId: string, clienteId: string) {
  const [conversa, cliente] = await Promise.all([
    prisma.conversa.findFirst({ where: { id: conversaId, empresaId }, select: { id: true, leadId: true } }),
    prisma.cliente.findFirst({ where: { id: clienteId, empresaId }, select: { id: true } }),
  ]);
  if (!conversa) throw new Error("Conversa não encontrada");
  if (!cliente) throw new Error("Cliente não encontrado");

  await prisma.conversa.update({ where: { id: conversaId }, data: { clienteId } });

  if (conversa.leadId) {
    await prisma.lead.update({ where: { id: conversa.leadId }, data: { clienteId } }).catch(() => {});
  }

  return getConversa(empresaId, conversaId);
}

/**
 * Descobre e grava o nome de um grupo. Best-effort: se a Evolution API não responder, a
 * conversa segue com o rótulo genérico em vez de travar o recebimento da mensagem.
 * Exportada porque também é usada pelo backfill dos grupos que já existiam.
 */
export async function resolverNomeGrupo(empresaId: string, conversaId: string, jid: string): Promise<string | null> {
  try {
    const config = await getConfiguracaoWhatsApp(empresaId);
    const evolutionConfig = paraEvolutionConfig(config);
    if (!evolutionConfig) return null;

    const resultado = await buscarNomeGrupo(evolutionConfig, jid);
    if (!resultado.success || !resultado.data) {
      console.error("[whatsapp] não foi possível obter o nome do grupo:", resultado.error);
      return null;
    }
    await prisma.conversa.update({ where: { id: conversaId }, data: { nomeContato: resultado.data } });
    return resultado.data;
  } catch (error) {
    console.error("[whatsapp] erro ao resolver nome do grupo:", error);
    return null;
  }
}

/**
 * Ponto de entrada do webhook: registra a mensagem recebida, linka
 * Cliente/Lead pelo telefone quando possível, e dispara o chatbot (se ativo)
 * em seguida. Retorna a conversa para o chamador (rota) poder logar/depurar.
 */
export async function registrarMensagemEntrada(
  empresaId: string,
  dados: {
    identidade: IdentidadeConversa;
    idExterno?: string | null;
    /** Mensagem que saiu deste número: eco de um envio nosso ou resposta dada pelo celular. */
    propria?: boolean;
    texto?: string;
    nomeContato?: string;
    enviadaEm?: Date;
    midia?: { mimeType: string; nomeArquivo?: string };
  },
) {
  const conversa = await encontrarOuCriarConversa(empresaId, dados.identidade, {
    nomeContato: dados.nomeContato ?? null,
  });

  // Idempotência: se esta mensagem já foi registrada, para aqui. Cobre a reentrega natural do
  // Baileys (notify + append) e o eco das mensagens que nós mesmos enviamos.
  if (dados.idExterno) {
    const jaRegistrada = await prisma.mensagem.findUnique({
      where: { conversaId_idExterno: { conversaId: conversa.id, idExterno: dados.idExterno } },
      select: { id: true },
    });
    if (jaRegistrada) return conversa;
  }

  // Em conversa individual o pushName é o nome do contato e vale promover pra identificar a
  // conversa. Em grupo é o nome de quem falou — batizaria o grupo com o nome do participante,
  // então o nome do grupo é buscado à parte, uma vez só.
  if (dados.identidade.tipo === "INDIVIDUAL") {
    if (dados.nomeContato && conversa.nomeContato !== dados.nomeContato) {
      await prisma.conversa
        .update({ where: { id: conversa.id }, data: { nomeContato: dados.nomeContato } })
        .catch(() => {});
    }
  } else if (!conversa.nomeContato) {
    await resolverNomeGrupo(empresaId, conversa.id, dados.identidade.jid);
  }

  let metadataMidia: Awaited<ReturnType<typeof salvarMidiaRecebida>> | null = null;
  if (dados.midia && dados.idExterno) {
    try {
      const config = await getConfiguracaoWhatsApp(empresaId);
      const evolutionConfig = paraEvolutionConfig(config);
      if (evolutionConfig) {
        // A URL que vem no payload aponta pro arquivo criptografado (.enc) do WhatsApp —
        // baixá-la direto devolve bytes ilegíveis. Quem decripta é a própria Evolution API.
        const base64 = await baixarMidiaPorId(evolutionConfig, dados.idExterno, dados.identidade.jid);
        if (base64.success && base64.data) {
          metadataMidia = await salvarMidiaRecebida(
            empresaId,
            conversa.id,
            Buffer.from(base64.data, "base64"),
            dados.midia.mimeType,
            dados.midia.nomeArquivo,
          );
        } else {
          console.error("[whatsapp] falha ao baixar mídia recebida:", base64.error);
        }
      }
    } catch (error) {
      // Mídia que não baixa não pode impedir o registro do texto/legenda.
      console.error("[whatsapp] erro ao processar mídia recebida:", error);
    }
  }

  const ehEntrada = !dados.propria;

  await prisma.mensagem.create({
    data: {
      conversaId: conversa.id,
      idExterno: dados.idExterno ?? null,
      direcao: ehEntrada ? "ENTRADA" : "SAIDA",
      conteudo: dados.texto ?? "",
      // Só faz sentido atribuir autor a mensagem de entrada: em fromMe o pushName é o nome do
      // próprio número da empresa, não de quem digitou.
      autorNome: ehEntrada ? (dados.nomeContato ?? null) : null,
      enviadaEm: dados.enviadaEm,
      statusEnvio: ehEntrada ? null : "ENVIADA",
      midiaUrl: metadataMidia?.caminhoRelativo ?? null,
      midiaDriveFileId: metadataMidia?.driveFileId ?? null,
      midiaTipo: metadataMidia?.tipo ?? null,
      midiaNomeArquivo: metadataMidia?.nomeArquivo ?? null,
      midiaMimeType: metadataMidia?.mimeType ?? null,
      midiaTamanhoBytes: metadataMidia?.tamanhoBytes ?? null,
    },
  });
  await prisma.conversa.update({
    where: { id: conversa.id },
    // Mensagem que saiu daqui não conta como não lida — pelo contrário, indica que já foi vista.
    data: ehEntrada
      ? { atualizadaEm: new Date(), naoLidas: { increment: 1 } }
      : { atualizadaEm: new Date(), naoLidas: 0 },
  });

  // Chatbot só responde pessoa, e só mensagem que chegou. Em grupo ele respondia a qualquer um
  // que falasse — e a resposta ainda ia pro destinatário errado.
  if (dados.texto && ehEntrada && dados.identidade.tipo === "INDIVIDUAL") {
    await processarChatbot(empresaId, conversa.id, dados.texto);
  }

  return conversa;
}

function dentroDoHorarioAtendimento(inicio: string | null, fim: string | null): boolean {
  if (!inicio || !fim) return true;
  const agora = new Date();
  const minutosAgora = agora.getHours() * 60 + agora.getMinutes();
  const [hIni, mIni] = inicio.split(":").map(Number);
  const [hFim, mFim] = fim.split(":").map(Number);
  const minutosIni = hIni * 60 + mIni;
  const minutosFim = hFim * 60 + mFim;
  return minutosAgora >= minutosIni && minutosAgora <= minutosFim;
}

/**
 * Chatbot baseado em regras (sem IA generativa, para ser previsível): mensagem
 * de boas-vindas na primeira mensagem de uma conversa nova, mensagem fora do
 * horário de atendimento quando configurado, e regras de palavra-chave
 * (contains, case-insensitive) por ordem — a primeira que bater responde.
 */
async function processarChatbot(empresaId: string, conversaId: string, textoRecebido: string) {
  const config = await getConfiguracaoWhatsApp(empresaId);
  if (!config.chatbotAtivo) return;

  const totalMensagensAnteriores = await prisma.mensagem.count({ where: { conversaId } });
  const primeiraMensagem = totalMensagensAnteriores <= 1; // a que acabou de ser criada já conta

  try {
    if (primeiraMensagem && config.mensagemBoasVindas) {
      await enviarMensagem(empresaId, conversaId, config.mensagemBoasVindas);
      return;
    }

    if (!dentroDoHorarioAtendimento(config.horarioAtendimentoInicio, config.horarioAtendimentoFim)) {
      if (config.mensagemForaHorario) await enviarMensagem(empresaId, conversaId, config.mensagemForaHorario);
      return;
    }

    const textoLower = textoRecebido.toLowerCase();
    const regraEncontrada = config.regrasChatbot
      .filter((r) => r.ativo)
      .find((r) => r.palavraChave === "" || textoLower.includes(r.palavraChave.toLowerCase()));
    if (regraEncontrada) {
      await enviarMensagem(empresaId, conversaId, regraEncontrada.resposta);
    }
  } catch {
    // Falha ao enviar a resposta automática não deve derrubar o recebimento da mensagem original.
  }
}

/** Substitui variáveis {{chave}} no template pelo valor correspondente em `dados` (sem coincidência, remove a variável). */
function preencherTemplate(template: string, dados: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, chave) => dados[chave] ?? "");
}

export type TipoAutomacaoWhatsApp = "ORCAMENTO_ENVIADO" | "ORCAMENTO_APROVADO" | "OP_CONCLUIDA";

/**
 * Dispara uma mensagem automática configurada para este gatilho, se ativa.
 * Chamado a partir de orcamentos.service.ts (envio/aprovação) e
 * pcp.service.ts (conclusão de OP) — nunca lança erro para não quebrar o
 * fluxo principal caso o WhatsApp não esteja configurado/conectado.
 */
export async function dispararAutomacao(
  empresaId: string,
  tipo: TipoAutomacaoWhatsApp,
  telefone: string | null | undefined,
  variaveis: Record<string, string>,
) {
  try {
    if (!telefone) return;
    const config = await getConfiguracaoWhatsApp(empresaId);
    if (config.status !== "CONECTADO") return;

    const mapa: Record<TipoAutomacaoWhatsApp, { ativa: boolean; texto: string | null }> = {
      ORCAMENTO_ENVIADO: { ativa: config.automacaoOrcamentoEnviadoAtiva, texto: config.automacaoOrcamentoEnviadoTexto },
      ORCAMENTO_APROVADO: {
        ativa: config.automacaoOrcamentoAprovadoAtiva,
        texto: config.automacaoOrcamentoAprovadoTexto,
      },
      OP_CONCLUIDA: { ativa: config.automacaoOpConcluidaAtiva, texto: config.automacaoOpConcluidaTexto },
    };
    const regra = mapa[tipo];
    if (!regra.ativa || !regra.texto) return;

    const identidade = identidadeDeTelefone(telefone);
    if (!identidade) return;

    const conversa = await encontrarOuCriarConversa(empresaId, identidade);
    const texto = preencherTemplate(regra.texto, variaveis);
    // Sem autor de propósito: automação não assina com o nome de nenhum vendedor.
    await enviarMensagem(empresaId, conversa.id, texto);
  } catch {
    // Automação é best-effort — nunca deve impedir a ação principal (enviar orçamento, concluir OP etc.).
  }
}
