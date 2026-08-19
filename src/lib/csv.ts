export function paraCsv(linhas: Record<string, string | number>[]): string {
  if (linhas.length === 0) return "";
  const colunas = Object.keys(linhas[0]);
  const escapar = (valor: string | number) => {
    const texto = String(valor);
    return /[",\n;]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
  };
  const cabecalho = colunas.join(";");
  const corpo = linhas.map((linha) => colunas.map((c) => escapar(linha[c])).join(";"));
  return [cabecalho, ...corpo].join("\n");
}

export function baixarCsv(nomeArquivo: string, linhas: Record<string, string | number>[]) {
  const csv = "﻿" + paraCsv(linhas);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = nomeArquivo;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
