import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/expresso/Section";
import { Button } from "@/components/ui/button";
import { Download, ExternalLink } from "lucide-react";

// PDF servido pelo próprio site (public/metodologia).
const METODOLOGIA_PDF = "/metodologia/Metodologia_de_Avaliacao_do_EXPRESSO.pdf";

export const Route = createFileRoute("/metodologia")({
  head: () => ({
    meta: [
      { title: "Conheça a Metodologia · Painel EXPRESSO" },
      {
        name: "description",
        content:
          "Conheça a Metodologia: indicadores e informações do Painel Executivo de Monitoramento das Avaliações no EXPRESSO, Governo de Goiás.",
      },
      { property: "og:title", content: "Conheça a Metodologia · Painel EXPRESSO" },
      {
        property: "og:description",
        content:
          "Conheça a Metodologia: indicadores e informações do Painel Executivo de Monitoramento das Avaliações no EXPRESSO, Governo de Goiás.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MetodologiaPage,
});

function MetodologiaPage() {
  const url = METODOLOGIA_PDF;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PageHeader
          title="Conheça a Metodologia"
          description="Documento oficial da metodologia de avaliação dos canais do Programa EXPRESSO."
        />
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <a href={url} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="mr-2 h-4 w-4" /> Abrir em nova aba
            </a>
          </Button>
          <Button asChild size="sm">
            <a href={url} download="Metodologia_de_Avaliacao_do_EXPRESSO.pdf">
              <Download className="mr-2 h-4 w-4" /> Baixar PDF
            </a>
          </Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <object
          data={url}
          type="application/pdf"
          className="h-[calc(100vh-220px)] min-h-[600px] w-full"
        >
          <iframe
            src={url}
            title="Metodologia de Avaliação do EXPRESSO"
            className="h-[calc(100vh-220px)] min-h-[600px] w-full"
          />
          <div className="p-6 text-sm text-muted-foreground">
            Seu navegador não conseguiu exibir o PDF.{" "}
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline"
            >
              Clique aqui para abrir o documento
            </a>
            .
          </div>
        </object>
      </div>
    </div>
  );
}
