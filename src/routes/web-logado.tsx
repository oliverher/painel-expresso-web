import { createFileRoute } from "@tanstack/react-router";
import { DigitalPage } from "@/components/expresso/DigitalPage";

export const Route = createFileRoute("/web-logado")({
  head: () => ({
    meta: [
      { title: "Portal Web Logado · Painel EXPRESSO" },
      {
        name: "description",
        content:
          "Portal Web Logado: indicadores e informações do Painel Executivo de Monitoramento das Avaliações no EXPRESSO, Governo de Goiás.",
      },
      { property: "og:title", content: "Portal Web Logado · Painel EXPRESSO" },
      {
        property: "og:description",
        content:
          "Portal Web Logado: indicadores e informações do Painel Executivo de Monitoramento das Avaliações no EXPRESSO, Governo de Goiás.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <DigitalPage
      channel="web_logado"
      title="Portal EXPRESSO Web — Logado"
      source="Aba 'Canais Digitais' (canal=WEB)"
    />
  ),
});
