import { createFileRoute } from "@tanstack/react-router";
import { DigitalPage } from "@/components/expresso/DigitalPage";

export const Route = createFileRoute("/app")({
  head: () => ({
    meta: [
      { title: "EXPRESSO App · Painel EXPRESSO" },
      {
        name: "description",
        content:
          "EXPRESSO App: indicadores e informações do Painel Executivo de Monitoramento das Avaliações no EXPRESSO, Governo de Goiás.",
      },
      { property: "og:title", content: "EXPRESSO App · Painel EXPRESSO" },
      {
        property: "og:description",
        content:
          "EXPRESSO App: indicadores e informações do Painel Executivo de Monitoramento das Avaliações no EXPRESSO, Governo de Goiás.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <DigitalPage channel="app" title="EXPRESSO App" source="Aba 'Canais Digitais' (canal=APP)" />
  ),
});
