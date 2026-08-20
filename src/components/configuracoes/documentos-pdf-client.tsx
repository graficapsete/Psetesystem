"use client";

import { useState } from "react";
import { toast } from "sonner";
import { GripVertical, Check } from "lucide-react";
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy, useSortable, arrayMove } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { BLOCOS_POR_TIPO, TEMPLATES_POR_TIPO, type TipoDocumentoPdf } from "@/lib/pdf/blocos";

interface ConfigDoc {
  template: string;
  blocosVisiveis: Record<string, boolean>;
  ordemExtras: string[];
  textoRodape: string | null;
}

const TIPO_LABEL: Record<TipoDocumentoPdf, string> = {
  ORCAMENTO: "Orçamento",
  ORDEM_PRODUCAO: "Ordem de Produção (OS)",
};

export function DocumentosPdfClient({ initial }: { initial: Record<TipoDocumentoPdf, ConfigDoc> }) {
  return (
    <div className="grid gap-4">
      <div>
        <h1 className="text-2xl font-semibold">Configuração de Documentos</h1>
        <p className="text-muted-foreground">
          Escolha o modelo e quais informações aparecem em cada PDF gerado pelo sistema.
        </p>
      </div>
      <Tabs defaultValue="ORCAMENTO">
        <TabsList>
          <TabsTrigger value="ORCAMENTO">{TIPO_LABEL.ORCAMENTO}</TabsTrigger>
          <TabsTrigger value="ORDEM_PRODUCAO">{TIPO_LABEL.ORDEM_PRODUCAO}</TabsTrigger>
        </TabsList>
        <TabsContent value="ORCAMENTO" className="mt-4">
          <ConfiguradorDocumento tipo="ORCAMENTO" initial={initial.ORCAMENTO} />
        </TabsContent>
        <TabsContent value="ORDEM_PRODUCAO" className="mt-4">
          <ConfiguradorDocumento tipo="ORDEM_PRODUCAO" initial={initial.ORDEM_PRODUCAO} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ConfiguradorDocumento({ tipo, initial }: { tipo: TipoDocumentoPdf; initial: ConfigDoc }) {
  const [template, setTemplate] = useState(initial.template);
  const [blocosVisiveis, setBlocosVisiveis] = useState(initial.blocosVisiveis);
  const [ordemExtras, setOrdemExtras] = useState(initial.ordemExtras);
  const [textoRodape, setTextoRodape] = useState(initial.textoRodape ?? "");
  const [salvando, setSalvando] = useState(false);

  const blocos = BLOCOS_POR_TIPO[tipo];
  const templates = TEMPLATES_POR_TIPO[tipo];
  const blocosToggle = blocos.filter((b) => !b.fixo && !b.reordenavel);
  const blocosReordenaveis = blocos.filter((b) => b.reordenavel);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

  function alternarBloco(chave: string, valor: boolean) {
    setBlocosVisiveis((atual) => ({ ...atual, [chave]: valor }));
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setOrdemExtras((atual) => {
      const oldIndex = atual.indexOf(String(active.id));
      const newIndex = atual.indexOf(String(over.id));
      if (oldIndex === -1 || newIndex === -1) return atual;
      return arrayMove(atual, oldIndex, newIndex);
    });
  }

  // garante que blocos reordenáveis ainda não presentes em ordemExtras apareçam no fim da lista
  const ordemCompleta = [
    ...ordemExtras.filter((c) => blocosReordenaveis.some((b) => b.chave === c)),
    ...blocosReordenaveis.filter((b) => !ordemExtras.includes(b.chave)).map((b) => b.chave),
  ];

  async function salvar() {
    setSalvando(true);
    try {
      const res = await fetch(`/api/configuracoes/documentos/${tipo}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ template, blocosVisiveis, ordemExtras: ordemCompleta, textoRodape }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error ?? "Erro ao salvar");
        return;
      }
      setOrdemExtras(ordemCompleta);
      toast.success("Configuração salva");
    } catch {
      toast.error("Erro ao conectar com o servidor");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="grid gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Modelo</CardTitle>
          <CardDescription>Escolha o modelo visual de {TIPO_LABEL[tipo].toLowerCase()}.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          {templates.map((t) => (
            <button
              key={t.chave}
              type="button"
              onClick={() => setTemplate(t.chave)}
              className={cn(
                "rounded-lg border p-4 text-left transition-colors",
                template === t.chave ? "border-primary bg-primary/5 ring-primary ring-1" : "hover:bg-accent/50",
              )}
            >
              <div className="flex items-center justify-between">
                <span className="font-medium">{t.nome}</span>
                {template === t.chave && <Check className="text-primary size-4" />}
              </div>
              <p className="text-muted-foreground mt-1 text-sm">{t.descricao}</p>
            </button>
          ))}
        </CardContent>
      </Card>

      {blocosToggle.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Informações fixas</CardTitle>
            <CardDescription>Mostrar ou ocultar no documento.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3">
            {blocosToggle.map((bloco) => (
              <label key={bloco.chave} className="flex items-center gap-2">
                <Checkbox
                  checked={blocosVisiveis[bloco.chave] ?? bloco.padraoVisivel ?? true}
                  onCheckedChange={(v) => alternarBloco(bloco.chave, v === true)}
                />
                <span className="text-sm">{bloco.label}</span>
              </label>
            ))}
          </CardContent>
        </Card>
      )}

      {blocosReordenaveis.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Blocos extras</CardTitle>
            <CardDescription>Marque para exibir e arraste para reordenar.</CardDescription>
          </CardHeader>
          <CardContent>
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={ordemCompleta} strategy={verticalListSortingStrategy}>
                <div className="grid gap-2">
                  {ordemCompleta.map((chave) => {
                    const bloco = blocosReordenaveis.find((b) => b.chave === chave);
                    if (!bloco) return null;
                    return (
                      <BlocoReordenavel
                        key={chave}
                        chave={chave}
                        label={bloco.label}
                        visivel={blocosVisiveis[chave] ?? bloco.padraoVisivel ?? true}
                        onToggle={(v) => alternarBloco(chave, v)}
                      />
                    );
                  })}
                </div>
              </SortableContext>
            </DndContext>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Rodapé personalizado</CardTitle>
          <CardDescription>Texto opcional exibido no rodapé do PDF (substitui o texto padrão).</CardDescription>
        </CardHeader>
        <CardContent>
          <Textarea
            rows={2}
            placeholder="Ex.: Empresa X — Comunicação Visual — (11) 99999-9999"
            value={textoRodape}
            onChange={(e) => setTextoRodape(e.target.value)}
          />
        </CardContent>
      </Card>

      <div>
        <Button onClick={salvar} disabled={salvando}>
          {salvando ? "Salvando..." : "Salvar configuração"}
        </Button>
      </div>
    </div>
  );
}

function BlocoReordenavel({
  chave,
  label,
  visivel,
  onToggle,
}: {
  chave: string;
  label: string;
  visivel: boolean;
  onToggle: (visivel: boolean) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: chave });
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 };

  return (
    <div ref={setNodeRef} style={style} className="bg-card flex items-center gap-2 rounded-md border px-3 py-2">
      <button type="button" {...attributes} {...listeners} className="text-muted-foreground cursor-grab touch-none">
        <GripVertical className="size-4" />
      </button>
      <Checkbox checked={visivel} onCheckedChange={(v) => onToggle(v === true)} />
      <span className="text-sm">{label}</span>
    </div>
  );
}
