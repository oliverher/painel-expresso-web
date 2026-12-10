import { createFileRoute } from "@tanstack/react-router";
import { useDataset, useEvaluations, rankCriteria } from "@/lib/expresso/store";
import { Section, PageHeader, LoadingState } from "@/components/expresso/Section";
import { HorizontalBars } from "@/components/expresso/Charts";
import { CHANNEL_SHORT, type Channel } from "@/lib/expresso/types";
import { useState } from "react";

export const Route = createFileRoute("/melhorias")({
  head: () => ({
    meta: [
      { title: "Pontos de Melhoria · Painel EXPRESSO" },
      {
        name: "description",
        content:
          "Pontos de Melhoria: indicadores e informações do Painel Executivo de Monitoramento das Avaliações no EXPRESSO, Governo de Goiás.",
      },
      { property: "og:title", content: "Pontos de Melhoria · Painel EXPRESSO" },
      {
        property: "og:description",
        content:
          "Pontos de Melhoria: indicadores e informações do Painel Executivo de Monitoramento das Avaliações no EXPRESSO, Governo de Goiás.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MelhoriasPage,
});

function MelhoriasPage() {
  const { data, isLoading } = useDataset();
  const evals = useEvaluations();
  const [mode, setMode] = useState<"pct" | "abs">("pct");
  if (isLoading || !data) return <LoadingState />;
  const channels: Channel[] = ["vapt", "balcao", "web_nao_logado", "web_logado", "app", "whatsapp"];

  const all = rankCriteria(evals, "imp");
  const channelOnly = rankCriteria(evals, "imp", "channel");
  const serviceOnly = rankCriteria(evals, "imp", "service");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pontos de Melhoria"
        description="Critérios sinalizados pelos cidadãos com notas de 0 a 6 (detratores), em todos os canais."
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

      <Section title="Ranking geral dos pontos de melhoria">
        <HorizontalBars data={all} color="var(--destructive)" showPct={mode === "pct"} />
      </Section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Section title="Atendimento / Canal">
          <HorizontalBars data={channelOnly} color="var(--destructive)" showPct={mode === "pct"} />
        </Section>
        <Section title="Serviço prestado">
          <HorizontalBars data={serviceOnly} color="var(--destructive)" showPct={mode === "pct"} />
        </Section>
      </div>

      <Section title="Por canal" subtitle="Top 8 critérios de cada canal">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {channels.map((c) => {
            const sub = evals.filter((e) => e.channel === c);
            const r = rankCriteria(sub, "imp").slice(0, 8);
            return (
              <div key={c} className="rounded-xl border border-border bg-secondary/30 p-3">
                <div className="mb-2 text-sm font-semibold text-primary-dark">
                  {CHANNEL_SHORT[c]}
                </div>
                <HorizontalBars
                  data={r}
                  color="var(--destructive)"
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
