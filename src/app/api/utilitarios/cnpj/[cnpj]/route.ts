import { NextResponse } from "next/server";
import { requireSession, authErrorResponse } from "@/lib/auth/permissions";

interface RespostaBrasilApi {
  razao_social?: string;
  nome_fantasia?: string;
  email?: string;
  ddd_telefone_1?: string;
  descricao_tipo_de_logradouro?: string;
  logradouro?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  municipio?: string;
  uf?: string;
  cep?: string;
  descricao_situacao_cadastral?: string;
  opcao_pelo_simples?: boolean;
  opcao_pelo_mei?: boolean;
}

export async function GET(_request: Request, { params }: { params: Promise<{ cnpj: string }> }) {
  try {
    await requireSession();
    const { cnpj } = await params;
    const digits = cnpj.replace(/\D/g, "");
    if (digits.length !== 14) {
      return NextResponse.json({ error: "CNPJ inválido — informe os 14 dígitos" }, { status: 400 });
    }

    let resposta: Response;
    try {
      resposta = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${digits}`, {
        signal: AbortSignal.timeout(10000),
        headers: {
          Accept: "application/json",
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
        },
      });
    } catch {
      return NextResponse.json(
        { error: "Não foi possível consultar o CNPJ agora. Tente novamente em instantes." },
        { status: 502 },
      );
    }

    if (resposta.status === 404) {
      return NextResponse.json({ error: "CNPJ não encontrado na Receita Federal" }, { status: 404 });
    }
    if (!resposta.ok) {
      return NextResponse.json(
        { error: "Não foi possível consultar o CNPJ agora. Tente novamente em instantes." },
        { status: 502 },
      );
    }

    const dados: RespostaBrasilApi = await resposta.json();
    const telefone = dados.ddd_telefone_1 ? dados.ddd_telefone_1.replace(/\D/g, "") : "";
    const logradouro = [dados.descricao_tipo_de_logradouro, dados.logradouro].filter(Boolean).join(" ").trim();

    return NextResponse.json({
      cnpj: digits,
      razaoSocial: dados.razao_social ?? "",
      nomeFantasia: dados.nome_fantasia || dados.razao_social || "",
      email: dados.email ?? "",
      telefone,
      logradouro,
      numero: dados.numero ?? "",
      complemento: dados.complemento ?? "",
      bairro: dados.bairro ?? "",
      cidade: dados.municipio ?? "",
      uf: dados.uf ?? "",
      cep: dados.cep ? dados.cep.replace(/\D/g, "") : "",
      situacao: dados.descricao_situacao_cadastral ?? "",
      simples: !!dados.opcao_pelo_simples,
      mei: !!dados.opcao_pelo_mei,
    });
  } catch (error) {
    return authErrorResponse(error) ?? NextResponse.json({ error: "Erro inesperado" }, { status: 500 });
  }
}
