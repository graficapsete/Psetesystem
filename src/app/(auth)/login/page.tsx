"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { RegistrationMark } from "@/components/ui/registration-mark";
import { loginSchema, type LoginInput } from "@/lib/validators/auth.schema";

export default function LoginPage() {
  const router = useRouter();
  const [enviando, setEnviando] = useState(false);

  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", senha: "" },
  });

  async function onSubmit(values: LoginInput) {
    setEnviando(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Não foi possível entrar");
        return;
      }
      if (data.precisaSelecionarEmpresa) {
        router.push("/selecionar-empresa");
      } else {
        router.push("/dashboard");
      }
      router.refresh();
    } catch {
      toast.error("Erro ao conectar com o servidor");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Card className="bg-popover shadow-xl">
      <CardHeader>
        <div className="mb-1 flex items-center gap-2">
          <RegistrationMark animar className="text-primary size-6 shrink-0" />
          <span className="font-heading text-lg leading-none font-bold tracking-tight">Sistema Psete</span>
        </div>
        <CardTitle>Entrar</CardTitle>
        <CardDescription>Acesse o sistema de gestão</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>E-mail</FormLabel>
                  <FormControl>
                    <Input type="email" autoComplete="email" placeholder="voce@empresa.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="senha"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Senha</FormLabel>
                  <FormControl>
                    <Input type="password" autoComplete="current-password" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" disabled={enviando} className="w-full">
              {enviando ? "Entrando..." : "Entrar"}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
