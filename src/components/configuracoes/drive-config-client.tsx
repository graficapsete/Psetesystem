"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { HardDrive, CircleCheck, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  useConfiguracaoDrive,
  useAtualizarConfiguracaoDrive,
  useDesconectarDrive,
  type ConfiguracaoDriveDetalhe,
} from "@/hooks/use-drive";
import type { ConfiguracaoDriveInput } from "@/lib/validators/drive.schema";
import { formatBytes, cn } from "@/lib/utils";

const MENSAGENS_ERRO: Record<string, string> = {
  cancelado: "Você cancelou a autorização no Google.",
  estado: "A autorização expirou ou não pôde ser validada. Tente conectar novamente.",
  troca: "O Google recusou a autorização. Tente novamente.",
  credenciais: "As credenciais do Google não estão configuradas no servidor.",
};

export function DriveConfigClient({ initial }: { initial: ConfiguracaoDriveDetalhe }) {
  const router = useRouter();
  const params = useSearchParams();
  const { data: config = initial } = useConfiguracaoDrive();
  const atualizar = useAtualizarConfiguracaoDrive();
  const desconectar = useDesconectarDrive();

  const form = useForm<ConfiguracaoDriveInput>({
    defaultValues: { pastaRaizNome: initial.pastaRaizNome, ativo: initial.ativo },
  });

  // O callback do OAuth volta com ?ok=1 ou ?erro=... — vira toast e some da URL.
  useEffect(() => {
    const ok = params.get("ok");
    const erro = params.get("erro");
    if (!ok && !erro) return;
    if (ok) toast.success("Google Drive conectado");
    if (erro) toast.error(MENSAGENS_ERRO[erro] ?? "Não foi possível conectar ao Google Drive.");
    router.replace("/configuracoes/drive");
  }, [params, router]);

  async function salvar(values: ConfiguracaoDriveInput) {
    try {
      await atualizar.mutateAsync(values);
      toast.success("Configuração do Drive salva");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  async function confirmarDesconexao() {
    try {
      await desconectar.mutateAsync();
      toast.success("Conta desconectada — novos arquivos voltam a ser salvos no servidor");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro inesperado");
    }
  }

  const percentualUso =
    config.espaco?.limiteBytes && config.espaco.usadoBytes != null
      ? Math.min(100, (config.espaco.usadoBytes / config.espaco.limiteBytes) * 100)
      : null;

  return (
    <div className="mx-auto grid max-w-2xl gap-6 p-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <HardDrive className="h-5 w-5" />
          Google Drive
        </h1>
        <p className="text-muted-foreground text-sm">
          Guarda as artes de produção e as mídias das conversas no Drive, para a equipe abrir direto pelo celular ou
          computador e para não encher o disco do servidor. Arquivos antigos continuam no servidor e seguem
          funcionando normalmente.
        </p>
      </div>

      {config.credenciaisAusentes && (
        <Card className="border-amber-500/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <TriangleAlert className="h-4 w-4 text-amber-600" />
              Credenciais não configuradas no servidor
            </CardTitle>
            <CardDescription>
              Falta definir <code>GOOGLE_DRIVE_CLIENT_ID</code>, <code>GOOGLE_DRIVE_CLIENT_SECRET</code> e{" "}
              <code>GOOGLE_DRIVE_REDIRECT_URI</code> nas variáveis de ambiente. Enquanto isso, todos os arquivos
              continuam sendo salvos no servidor.
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      {config.precisaReconectar && (
        <Card className="border-destructive/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <TriangleAlert className="text-destructive h-4 w-4" />
              Reconecte a conta
            </CardTitle>
            <CardDescription>
              {config.mensagemErro ??
                "A conexão com o Google expirou ou foi revogada."}{" "}
              Os novos arquivos estão sendo salvos no servidor até você reconectar.
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Conta conectada</CardTitle>
          <CardDescription>
            {config.conectado
              ? "Os arquivos são enviados para o Drive desta conta."
              : "Conecte uma conta Google para começar a enviar os arquivos para o Drive."}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          {config.conectado ? (
            <>
              <div className="flex items-center gap-2 text-sm">
                <CircleCheck className="h-4 w-4 text-emerald-600" />
                <span>
                  Conectado como <span className="font-medium">{config.contaEmail ?? "conta do Google"}</span>
                </span>
              </div>

              {config.espaco?.usadoBytes != null && (
                <div className="grid gap-1.5">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Espaço usado no Google</span>
                    <span className="font-medium">
                      {formatBytes(config.espaco.usadoBytes)}
                      {config.espaco.limiteBytes ? ` de ${formatBytes(config.espaco.limiteBytes)}` : ""}
                    </span>
                  </div>
                  {percentualUso != null && (
                    <>
                      <div className="bg-muted h-2 w-full overflow-hidden rounded-full">
                        <div
                          className={cn(
                            "h-full rounded-full transition-all",
                            percentualUso >= 90 ? "bg-destructive" : percentualUso >= 75 ? "bg-amber-500" : "bg-emerald-600",
                          )}
                          style={{ width: `${percentualUso}%` }}
                        />
                      </div>
                      {percentualUso >= 75 && (
                        <p className="text-xs text-amber-600 dark:text-amber-400">
                          O espaço está acabando. Quando encher, os arquivos voltam a ser salvos no servidor
                          automaticamente.
                        </p>
                      )}
                    </>
                  )}
                </div>
              )}

              <div className="flex gap-2">
                <Button variant="outline" size="sm" asChild>
                  <a href="/api/configuracoes/drive/autorizar">Reconectar</a>
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="outline" size="sm" disabled={desconectar.isPending}>
                      Desconectar
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Desconectar o Google Drive?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Os arquivos que já estão no Drive continuam lá e seguem sendo baixados normalmente pelo
                        sistema. Os próximos uploads passam a ser salvos no servidor.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction onClick={confirmarDesconexao}>Desconectar</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </>
          ) : (
            // Âncora de verdade, não fetch: o redirect para accounts.google.com é
            // cross-origin e não pode ser seguido por XHR.
            <Button asChild disabled={config.credenciaisAusentes} className="w-fit">
              <a href="/api/configuracoes/drive/autorizar">Conectar com o Google</a>
            </Button>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Preferências</CardTitle>
          <CardDescription>
            Se o Drive estiver fora do ar ou sem espaço, o arquivo é salvo no servidor automaticamente — nada se perde.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(salvar)} className="grid gap-4">
              <FormField
                control={form.control}
                name="pastaRaizNome"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Pasta no Drive</FormLabel>
                    <FormControl>
                      <Input placeholder="Sistema Psete" {...field} />
                    </FormControl>
                    <FormDescription>
                      Criada automaticamente na raiz do Drive. Dentro dela ficam as subpastas{" "}
                      <span className="font-medium">Artes</span> (uma por OS) e{" "}
                      <span className="font-medium">Conversas</span> (uma por contato).
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="ativo"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center gap-2 space-y-0">
                    <FormControl>
                      <Checkbox checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} />
                    </FormControl>
                    <FormLabel className="font-normal">Salvar novos arquivos no Google Drive</FormLabel>
                  </FormItem>
                )}
              />

              <Button type="submit" disabled={atualizar.isPending} className="w-fit">
                {atualizar.isPending ? "Salvando..." : "Salvar"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
