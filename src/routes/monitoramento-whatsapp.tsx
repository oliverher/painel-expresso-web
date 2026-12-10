import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/expresso/Section";
import { Button } from "@/components/ui/button";
import { ExternalLink } from "lucide-react";

// Painel independente, publicado em outro projeto; aqui é exibido incorporado.
const MONITORAMENTO_WHATSAPP_URL = "https://monitoramento-servicos-whatsapp.vercel.app/";

export const Route = createFileRoute("/monitoramento-whatsapp")({
  head: () => ({
    meta: [
      { title: "Monitoramento dos Serviços no Whatsapp · Painel EXPRESSO" },
      {
        name: "description",
        content:
          "Monitoramento diário da utilização e da avaliação dos serviços públicos disponibilizados pelo WhatsApp.",
      },
    ],
  }),
  component: MonitoramentoWhatsappPage,
});

function MonitoramentoWhatsappPage() {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PageHeader
          title="Monitoramento dos Serviços no Whatsapp"
          description="Acompanhamento diário da utilização e da avaliação dos serviços públicos disponibilizados pelo WhatsApp."
        />
        <Button asChild variant="outline" size="sm">
          <a href={MONITORAMENTO_WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="mr-2 h-4 w-4" /> Abrir em nova aba
          </a>
        </Button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border-strong bg-card shadow-sm">
        <iframe
          src={MONITORAMENTO_WHATSAPP_URL}
          title="Monitoramento dos Serviços no Whatsapp"
          className="h-[calc(100vh-200px)] min-h-[600px] w-full"
          loading="lazy"
          referrerPolicy="no-referrer"
        />
      </div>
    </div>
  );
}
