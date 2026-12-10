import { createFileRoute } from "@tanstack/react-router";
import {
  useChannelEvaluations,
  useDataset,
  npsFromEvals,
  rankCriteria,
} from "@/lib/expresso/store";
import { KpiCard } from "@/components/expresso/KpiCard";
import { NpsGauge } from "@/components/expresso/NpsGauge";
import { Section, PageHeader, LoadingState } from "@/components/expresso/Section";
import { HorizontalBars, NpsDistribution } from "@/components/expresso/Charts";
import { Globe, MessageSquare, AlertTriangle, Sparkles } from "lucide-react";
import { classifySentiment, isValidComment, sentimentScore } from "@/lib/expresso/sentiment";
import { useMonth } from "@/lib/expresso/month-context";
import { volumeFor, fmtVolume } from "@/lib/expresso/volumes";

function fmtBr(n: number, digits = 2): string {
  return n.toLocaleString("pt-BR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export const Route = createFileRoute("/web-nao-logado")({
  head: () => ({
    meta: [
      { title: "Portal Web (não logado) · Painel EXPRESSO" },
      {
        name: "description",
        content:
          "Portal Web (não logado): indicadores e informações do Painel Executivo de Monitoramento das Avaliações no EXPRESSO, Governo de Goiás.",
      },
      { property: "og:title", content: "Portal Web (não logado) · Painel EXPRESSO" },
      {
        property: "og:description",
        content:
          "Portal Web (não logado): indicadores e informações do Painel Executivo de Monitoramento das Avaliações no EXPRESSO, Governo de Goiás.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: WebNaoLogado,
});

function WebNaoLogado() {
  const { isLoading } = useDataset();
  const evals = useChannelEvaluations("web_nao_logado");
  const { month } = useMonth();
  if (isLoading) return <LoadingState />;

  const nps = npsFromEvals(evals, "channelScore");
  const imp = rankCriteria(evals, "imp");
  const high = rankCriteria(evals, "high");
  const acessosNum = volumeFor("web_nao_logado", month);
  const taxa = acessosNum > 0 ? (evals.length / acessosNum) * 100 : null;
  const recentes = [...evals]
    .filter((e) => isValidComment(e.comment))
    .slice(-10)
    .reverse();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Portal EXPRESSO Web — Ambiente não logado"
        source="Aba 'Portal Expresso' (colunas J–W)"
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Avaliações recebidas"
          value={evals.length.toLocaleString("pt-BR")}
          icon={MessageSquare}
          tone="primary"
        />
        <KpiCard label="Acessos ao Portal" value={fmtVolume(acessosNum)} icon={Globe} />
        <KpiCard
          label="Taxa de avaliação"
          value={taxa != null ? `${fmtBr(taxa, 3)}%` : "—"}
          icon={Globe}
          tone="gold"
        />
        <KpiCard
          label="NPS do Portal Web — Ambiente não logado"
          value={nps.total ? fmtBr(nps.nps, 2) : "—"}
          icon={Sparkles}
          tone="success"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <NpsGauge nps={nps} label="NPS Portal Web — Ambiente não logado" />
        <Section title="Distribuição das notas">
          <NpsDistribution nps={nps} />
        </Section>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <KpiCard
          label="Principal ponto de melhoria"
          value={<span className="text-base">{imp[0]?.label ?? "—"}</span>}
          hint={imp[0] && `${imp[0].count} marcações`}
          icon={AlertTriangle}
          tone="danger"
        />
        <KpiCard
          label="Principal ponto de destaque"
          value={<span className="text-base">{high[0]?.label ?? "—"}</span>}
          hint={high[0] && `${high[0].count} marcações`}
          icon={Sparkles}
          tone="gold"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Section
          title="Pontos de melhoria do Portal"
          subtitle="Critérios sinalizados em notas 0 a 6"
        >
          <HorizontalBars data={imp} color="var(--destructive)" />
        </Section>
        <Section title="Pontos de destaque do Portal" subtitle="O que mais agradou — notas 9 a 10">
          <HorizontalBars data={high} color="var(--success)" />
        </Section>
      </div>

      <Section title="Comentários recentes" subtitle="Anonimizados — sem dados pessoais">
        <ul className="space-y-2">
          {recentes.length === 0 && (
            <li className="text-sm text-muted-foreground">Sem comentários recentes.</li>
          )}
          {recentes.map((e, i) => {
            const cl = classifySentiment(e.comment, sentimentScore(e));
            return (
              <li key={i} className="rounded-xl border border-border bg-secondary/30 p-3 text-sm">
                <div className="mb-1 flex items-center gap-2 text-xs text-muted-foreground">
                  <span>Nota {e.channelScore ?? "—"}</span>
                  {cl && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${cl === "positivo" ? "bg-success/15 text-success" : cl === "negativo" ? "bg-destructive/15 text-destructive" : "bg-gold/20"}`}
                    >
                      {cl}
                    </span>
                  )}
                </div>
                <p className="text-foreground">{e.comment}</p>
              </li>
            );
          })}
        </ul>
      </Section>
    </div>
  );
}
