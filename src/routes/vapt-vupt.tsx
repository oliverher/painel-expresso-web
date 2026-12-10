import { createFileRoute } from "@tanstack/react-router";
import { PresencialPage } from "@/components/expresso/PresencialPage";

export const Route = createFileRoute("/vapt-vupt")({
  head: () => ({
    meta: [
      { title: "Vapt Vupt · Painel EXPRESSO" },
      {
        name: "description",
        content:
          "Vapt Vupt: indicadores e informações do Painel Executivo de Monitoramento das Avaliações no EXPRESSO, Governo de Goiás.",
      },
      { property: "og:title", content: "Vapt Vupt · Painel EXPRESSO" },
      {
        property: "og:description",
        content:
          "Vapt Vupt: indicadores e informações do Painel Executivo de Monitoramento das Avaliações no EXPRESSO, Governo de Goiás.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <PresencialPage
      channel="vapt"
      title="EXPRESSO Loja — Vapt Vupt"
      source="Aba 'Vapt Vupt' (colunas I–AH)"
    />
  ),
});
