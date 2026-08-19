"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Download, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { formatCentavos } from "@/lib/utils";

const STATUS_LABEL: Record<string, string> = {
  RASCUNHO: "Rascunho",
  ENVIADO: "Aguardando sua aprovação",
  APROVADO: "Aprovado",
  REJEITADO: "Recusado",
  EXPIRADO: "Expirado",
  CONVERTIDO: "Aprovado — em produção",
};

interface OrcamentoPublico {
  numero: number;
  versao: number;
  status: string;
  validadeDias: number;
  observacoes: string | null;
  subtotalCentavos: number;
  descontoCentavos: number;
  totalCentavos: number;
  criadoEm: string;
  empresa: { nomeFantasia: string; razaoSocial: string; cnpj: string; telefone: string | null; email: string | null };
  cliente: { nome: string; documento: string };
  vendedor: { nome: string };
  itens: { descricao: string; quantidade: number; areaM2: number | null; precoUnitarioCentavos: number; precoTotalCentavos: number }[];
}

export function OrcamentoPublicoClient({ token, orcamento: inicial }: { token: string; orcamento: OrcamentoPublico }) {
  const [orcamento, setOrcamento] = useState(inicial);
  const [enviando, setEnviando] = useState(false);
  const podeResponder = orcamento.status === "ENVIADO";

  async function responder(aprovado: boolean) {
    setEnviando(true);
    try {
      const res = await fetch(`/api/publico/orcamentos/${token}/responder`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aprovado }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Não foi possível registrar sua resposta");
        return;
      }
      setOrcamento((o) => ({ ...o, status: data.status }));
      toast.success(aprovado ? "Orçamento aprovado! Entraremos em contato." : "Orçamento recusado.");
    } catch {
      toast.error("Erro ao conectar com o servidor");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl p-4 py-10">
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold">{orcamento.empresa.nomeFantasia}</h1>
          <p className="text-muted-foreground text-sm">{orcamento.empresa.razaoSocial}</p>
          <p className="text-muted-foreground text-sm">CNPJ {orcamento.empresa.cnpj}</p>
        </div>
        <Button variant="outline" size="sm" asChild>
          <a href={`/api/publico/orcamentos/${token}/pdf`} target="_blank" rel="noopener noreferrer">
            <Download className="size-3.5" />
            Baixar PDF
          </a>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>
              Orçamento #{orcamento.numero}
              {orcamento.versao > 1 ? ` (v${orcamento.versao})` : ""}
            </CardTitle>
            <Badge variant={orcamento.status === "REJEITADO" ? "destructive" : "default"}>
              {STATUS_LABEL[orcamento.status] ?? orcamento.status}
            </Badge>
          </div>
          <p className="text-muted-foreground text-sm">
            Para {orcamento.cliente.nome} · Válido por {orcamento.validadeDias} dias a partir de{" "}
            {new Date(orcamento.criadoEm).toLocaleDateString("pt-BR")}
          </p>
        </CardHeader>
        <CardContent className="grid gap-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Descrição</TableHead>
                <TableHead>Qtd.</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orcamento.itens.map((item, i) => (
                <TableRow key={i}>
                  <TableCell className="font-medium">{item.descricao}</TableCell>
                  <TableCell>
                    {item.quantidade}
                    {item.areaM2 ? ` (${item.areaM2.toFixed(2)} m²)` : ""}
                  </TableCell>
                  <TableCell className="text-right">{formatCentavos(item.precoTotalCentavos)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <div className="ml-auto grid w-56 gap-1">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span>{formatCentavos(orcamento.subtotalCentavos)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Desconto</span>
              <span>-{formatCentavos(orcamento.descontoCentavos)}</span>
            </div>
            <Separator />
            <div className="flex justify-between text-lg font-semibold">
              <span>Total</span>
              <span>{formatCentavos(orcamento.totalCentavos)}</span>
            </div>
          </div>

          {orcamento.observacoes && (
            <div>
              <h4 className="mb-1 text-sm font-semibold">Observações</h4>
              <p className="text-sm">{orcamento.observacoes}</p>
            </div>
          )}

          {podeResponder && (
            <div className="flex justify-end gap-2 border-t pt-4">
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" disabled={enviando}>
                    <X className="size-4" />
                    Recusar
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Recusar este orçamento?</AlertDialogTitle>
                    <AlertDialogDescription>Esta ação não pode ser desfeita por aqui.</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={() => responder(false)}>Confirmar recusa</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
              <Button disabled={enviando} onClick={() => responder(true)}>
                <Check className="size-4" />
                Aprovar orçamento
              </Button>
            </div>
          )}

          {!podeResponder && orcamento.status !== "RASCUNHO" && (
            <p className="text-muted-foreground border-t pt-4 text-sm">
              {orcamento.status === "APROVADO" || orcamento.status === "CONVERTIDO"
                ? "Você já aprovou este orçamento. Entraremos em contato em breve."
                : orcamento.status === "REJEITADO"
                  ? "Este orçamento foi recusado."
                  : "Este orçamento não está mais disponível para resposta."}
            </p>
          )}
        </CardContent>
      </Card>

      <p className="text-muted-foreground mt-6 text-center text-xs">
        Vendedor responsável: {orcamento.vendedor.nome}
        {orcamento.empresa.telefone ? ` · ${orcamento.empresa.telefone}` : ""}
      </p>
    </div>
  );
}
