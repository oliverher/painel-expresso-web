import { createFileRoute } from "@tanstack/react-router";
import { DigitalPage } from "@/components/expresso/DigitalPage";

export const Route = createFileRoute("/whatsapp")({
  head: () => ({
    meta: [
      { title: "EXPRESSO WhatsApp · Painel EXPRESSO" },
      {
        name: "description",
        content:
          "Monitoramento das avaliações do canal EXPRESSO WhatsApp: NPS, serviços avaliados, pontos de melhoria e destaque.",
      },
      { property: "og:title", content: "EXPRESSO WhatsApp · Painel EXPRESSO" },
      {
        property: "og:description",
        content: "Indicadores de satisfação e NPS do canal EXPRESSO WhatsApp.",
      },
    ],
  }),
  component: () => (
    <DigitalPage
      channel="whatsapp"
      title="EXPRESSO WhatsApp"
      source="Aba 'Canais Digitais' (canal=WHATSAPP)"
    />
  ),
});
