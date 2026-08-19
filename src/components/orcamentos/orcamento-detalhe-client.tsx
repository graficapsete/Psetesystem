"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useState } from "react";
import { ArrowLeft, Download, Link2, Eye } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  useAtualizarStatusOrcamento,
  useConverterEmOrdemProducao,
  useOrcamento,
  type OrcamentoDetalhe,
} from "@/hooks/use-orcamentos";
import { formatCentavos } from "@/lib/utils";

const STATUS_LABEL: Record<string, string> = {
  RASCUNHO: "Rascunho",
  ENVIADO: "Enviado",
  APROVADO: "Aprovado",
  REJEITADO: "Rejeitado",
  EXPIRADO: "Expirado",
  CONVERTIDO: "Convertido",
};

const STATUS_VARIANT: Record<string, "default" | "outline" | "secondary" | "destructive"> = {
  RASCUNHO: "outline",
  ENVIADO: "secondary",
  APROVADO: "default",
  REJEITADO: "destructive",
  EXPIRADO: "destructive",
  CONVERTIDO: "default",
};

export function OrcamentoDetalheClient({ orcamento: inicial }: { orcamento: OrcamentoDetalhe }) {
  const { data: orcamento = inicial } = useOrcamento(inicial.id);
  const atualizarStatus = useAtualizarStatusOrcamento(orcamento.id);
  const converter = useConverterEmOrdemProducao(orcamento.id);
  const router = useRouter();
  const [gerandoLink, setGerandoLink] = useState(false);

  async function copiarLinkPublico() {
    setGerandoLink(true);
    try {
      const res = await fetch(`/api/orcamentos/${orcamento.id}/link`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Não foi possível gerar o link");
        return;
      }
      const url = `${window.location.origin}/orcamento/${data.token}`;
      await navigator.clipboard.writeText(url);
      toast.success("Link copiado! Envie para o cliente aprovar online.");
    } catch {
      toast.error("Erro ao gerar o link");
    } finally {
      setGerandoLink(false);
    }
  }

  async function mudarStatus(status: "ENVIADO" | "APROVADO" | "REJEITADO") {
    try {
      await atualizarStatus.mutateAsync(status);
      toast.success("Status atualizado");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  async function converterEmOP() {
    try {
      const op = await converter.mutateAsync();
      toast.success(`Ordem de Produção #${op.numero} criada`);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  return (
    <div className="grid gap-4">
      <div>
        <Button variant="ghost" size="sm" asChild className="mb-2 -ml-2">
          <Link href="/orcamentos">
            <ArrowLeft className="size-3.5" />
            Voltar
          </Link>
        </Button>
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-semibold">
                Orçamento #{orcamento.numero}
                {orcamento.versao > 1 && ` v${orcamento.versao}`}
              </h1>
              <Badge variant={STATUS_VARIANT[orcamento.status]}>{STATUS_LABEL[orcamento.status]}</Badge>
            </div>
            <p className="text-muted-foreground">
              {orcamento.cliente.nome} · Vendedor: {orcamento.vendedor.nome}
            </p>
            {orcamento.linkPublicoToken && (
              <div className="text-muted-foreground mt-1 flex items-center gap-1.5 text-sm">
                <Eye className="size-3.5" />
                {orcamento._count.visualizacoes === 0 ? (
                  <span>O cliente ainda não abriu o link</span>
                ) : (
                  <span>
                    Visualizado {orcamento._count.visualizacoes}{" "}
                    {orcamento._count.visualizacoes === 1 ? "vez" : "vezes"} pelo cliente
                    {orcamento.visualizacoes[0] && (
                      <>
                        {" "}
                        · última{" "}
                        {formatDistanceToNow(new Date(orcamento.visualizacoes[0].visualizadoEm), {
                          locale: ptBR,
                          addSuffix: true,
                        })}
                      </>
                    )}
                  </span>
                )}
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="icon" asChild title="Baixar PDF">
              <a href={`/api/orcamentos/${orcamento.id}/pdf`} target="_blank" rel="noopener noreferrer">
                <Download className="size-4" />
              </a>
            </Button>
            {(orcamento.status === "ENVIADO" || orcamento.status === "APROVADO") && (
              <Button variant="outline" size="icon" disabled={gerandoLink} onClick={copiarLinkPublico} title="Copiar link para o cliente">
                <Link2 className="size-4" />
              </Button>
            )}
            {orcamento.status === "RASCUNHO" && (
              <Button disabled={atualizarStatus.isPending} onClick={() => mudarStatus("ENVIADO")}>
                Enviar ao cliente
              </Button>
            )}
            {orcamento.status === "ENVIADO" && (
              <>
                <Button
                  variant="outline"
                  disabled={atualizarStatus.isPending}
                  onClick={() => mudarStatus("REJEITADO")}
                >
                  Rejeitar
                </Button>
                <Button disabled={atualizarStatus.isPending} onClick={() => mudarStatus("APROVADO")}>
                  Aprovar
                </Button>
              </>
            )}
            {orcamento.status === "APROVADO" && (
              <Button disabled={converter.isPending} onClick={converterEmOP}>
                {converter.isPending ? "Convertendo..." : "Converter em Ordem de Produção"}
              </Button>
            )}
            {orcamento.ordemProducao && (
              <Badge variant="secondary">OP #{orcamento.ordemProducao.numero}</Badge>
            )}
          </div>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Itens</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Descrição</TableHead>
                <TableHead>Quantidade</TableHead>
                <TableHead>Custo</TableHead>
                <TableHead>Preço unitário</TableHead>
                <TableHead>Preço total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orcamento.itens.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.descricao}</TableCell>
                  <TableCell>
                    {item.quantidade}
                    {item.areaM2 ? ` (${item.areaM2.toFixed(2)} m²)` : ""}
                  </TableCell>
                  <TableCell>{formatCentavos(item.custoTotalCentavos)}</TableCell>
                  <TableCell>{formatCentavos(item.precoUnitarioCentavos)}</TableCell>
                  <TableCell>{formatCentavos(item.precoTotalCentavos)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <div className="mt-4 ml-auto grid max-w-xs gap-2">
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
        </CardContent>
      </Card>

      {orcamento.observacoes && (
        <Card>
          <CardHeader>
            <CardTitle>Observações</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm">{orcamento.observacoes}</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
