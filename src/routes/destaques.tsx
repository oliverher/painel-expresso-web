import { createFileRoute } from "@tanstack/react-router";
import { useDataset, useEvaluations, rankCriteria } from "@/lib/expresso/store";
import { Section, PageHeader, LoadingState } from "@/components/expresso/Section";
import { HorizontalBars } from "@/components/expresso/Charts";
import { CHANNEL_SHORT, type Channel } from "@/lib/expresso/types";
import { useState } from "react";

export const Route = createFileRoute("/destaques")({
  head: () => ({
    meta: [
      { title: "Pontos de Destaque · Painel EXPRESSO" },
      {
        name: "description",
        content:
          "Pontos de Destaque: indicadores e informações do Painel Executivo de Monitoramento das Avaliações no EXPRESSO, Governo de Goiás.",
      },
      { property: "og:title", content: "Pontos de Destaque · Painel EXPRESSO" },
      {
        property: "og:description",
        content:
          "Pontos de Destaque: indicadores e informações do Painel Executivo de Monitoramento das Avaliações no EXPRESSO, Governo de Goiás.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DestaquesPage,
});

function DestaquesPage() {
  const { data, isLoading } = useDataset();
  const evals = useEvaluations();
  const [mode, setMode] = useState<"pct" | "abs">("pct");
  if (isLoading || !data) return <LoadingState />;
  const channels: Channel[] = ["vapt", "balcao", "web_nao_logado", "web_logado", "app", "whatsapp"];

  const all = rankCriteria(evals, "high");
  const channelOnly = rankCriteria(evals, "high", "channel");
  const serviceOnly = rankCriteria(evals, "high", "service");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pontos de Destaque"
        description="Fatores positivos sinalizados pelos cidadãos com notas de 9 a 10 (promotores), em todos os canais."
      />

      <div className="flex items-center gap-2 text-sm">
        <span className="text-muted-foreground">Visualização:</span>
        <div className="inline-flex overflow-hidden rounded-lg border border-border">
          <button
            onClick={() => setMode("pct")}
            className={`px-3 py-1.5 ${mode === "pct" ? "bg-primary text-primary-foreground" : "bg-card"}`}
          >
            Percentual
          </button>
          <button
            onClick={() => setMode("abs")}
            className={`px-3 py-1.5 ${mode === "abs" ? "bg-primary text-primary-foreground" : "bg-card"}`}
          >
            Absoluto
          </button>
        </div>
      </div>

      <Section title="Ranking geral dos pontos de destaque">
        <HorizontalBars data={all} color="var(--success)" showPct={mode === "pct"} />
      </Section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Section title="Atendimento / Canal">
          <HorizontalBars data={channelOnly} color="var(--success)" showPct={mode === "pct"} />
        </Section>
        <Section title="Serviço prestado">
          <HorizontalBars data={serviceOnly} color="var(--success)" showPct={mode === "pct"} />
        </Section>
      </div>

      <Section title="Por canal" subtitle="Top 8 fatores positivos por canal">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {channels.map((c) => {
            const sub = evals.filter((e) => e.channel === c);
            const r = rankCriteria(sub, "high").slice(0, 8);
            return (
              <div key={c} className="rounded-xl border border-border bg-secondary/30 p-3">
                <div className="mb-2 text-sm font-semibold text-primary-dark">
                  {CHANNEL_SHORT[c]}
                </div>
                <HorizontalBars
                  data={r}
                  color="var(--success)"
                  height={r.length * 30 + 30}
                  showPct={mode === "pct"}
                />
              </div>
            );
          })}
        </div>
      </Section>
    </div>
  );
}
