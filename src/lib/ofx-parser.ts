// Parser mínimo de extrato OFX (formato usado por praticamente todo banco brasileiro
// para exportação de extrato). OFX 1.x é SGML — muitas tags não têm fechamento
// (ex.: <TRNTYPE>DEBIT sem </TRNTYPE>) — então não dá pra usar um parser XML comum.
// Aqui extraímos cada bloco <STMTTRN> e lemos os valores das tags conhecidas até a
// próxima tag ou quebra de linha.

export interface OfxTransacao {
  fitid: string;
  data: string; // YYYY-MM-DD
  valorCentavos: number; // negativo = saída/débito, positivo = entrada/crédito
  descricao: string;
  tipo: string | null;
}

function extrairTag(bloco: string, tag: string): string | null {
  const regex = new RegExp(`<${tag}>([^<\r\n]*)`, "i");
  const match = bloco.match(regex);
  return match ? match[1].trim() : null;
}

function dividirEmBlocos(conteudo: string): string[] {
  const comFechamento = conteudo.match(/<STMTTRN>[\s\S]*?<\/STMTTRN>/gi);
  if (comFechamento && comFechamento.length > 0) return comFechamento;
  // fallback para OFX sem fechamento de tag: cada bloco vai até o próximo <STMTTRN>
  const partes = conteudo.split(/<STMTTRN>/i).slice(1);
  return partes.map((p) => p.split(/<STMTTRN>/i)[0]);
}

function formatarData(bruta: string | null): string | null {
  if (!bruta || bruta.length < 8) return null;
  const ano = bruta.slice(0, 4);
  const mes = bruta.slice(4, 6);
  const dia = bruta.slice(6, 8);
  return `${ano}-${mes}-${dia}`;
}

export function parseOfx(conteudo: string): OfxTransacao[] {
  const blocos = dividirEmBlocos(conteudo);
  const transacoes: OfxTransacao[] = [];

  for (const bloco of blocos) {
    const fitid = extrairTag(bloco, "FITID");
    const data = formatarData(extrairTag(bloco, "DTPOSTED"));
    const valorBruto = extrairTag(bloco, "TRNAMT");
    if (!fitid || !data || !valorBruto) continue;

    const valorCentavos = Math.round(parseFloat(valorBruto.replace(",", ".")) * 100);
    if (!Number.isFinite(valorCentavos)) continue;

    const nome = extrairTag(bloco, "NAME") ?? extrairTag(bloco, "PAYEE");
    const memo = extrairTag(bloco, "MEMO");
    const descricao = nome || memo || "Transação bancária";
    const tipo = extrairTag(bloco, "TRNTYPE");

    transacoes.push({ fitid, data, valorCentavos, descricao, tipo });
  }

  return transacoes;
}
