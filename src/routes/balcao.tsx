import { createFileRoute } from "@tanstack/react-router";
import { PresencialPage } from "@/components/expresso/PresencialPage";

export const Route = createFileRoute("/balcao")({
  head: () => ({
    meta: [
      { title: "EXPRESSO Balcão · Painel EXPRESSO" },
      {
        name: "description",
        content:
          "EXPRESSO Balcão: indicadores e informações do Painel Executivo de Monitoramento das Avaliações no EXPRESSO, Governo de Goiás.",
      },
      { property: "og:title", content: "EXPRESSO Balcão · Painel EXPRESSO" },
      {
        property: "og:description",
        content:
          "EXPRESSO Balcão: indicadores e informações do Painel Executivo de Monitoramento das Avaliações no EXPRESSO, Governo de Goiás.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <PresencialPage channel="balcao" title="EXPRESSO Balcão" source="Aba 'Balcão' (colunas I–AH)" />
  ),
});
