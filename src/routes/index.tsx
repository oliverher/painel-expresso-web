import { createFileRoute } from "@tanstack/react-router";
import { useDataset, useEvaluations } from "@/lib/expresso/store";
import { computeNps, formatNps } from "@/lib/expresso/nps";
import { CHANNEL_LABEL, CHANNEL_SHORT, type Channel } from "@/lib/expresso/types";
import { KpiCard } from "@/components/expresso/KpiCard";
import { NpsGauge } from "@/components/expresso/NpsGauge";
import { Section, PageHeader, LoadingState } from "@/components/expresso/Section";
import { HorizontalBars, VerticalBars } from "@/components/expresso/Charts";
import { ZoneBadge } from "@/components/expresso/ZoneBadge";
import { rankCriteria, npsGeneral, npsFromEvals } from "@/lib/expresso/store";
import {
  Award,
  Users,
  MessageSquare,
  TrendingUp,
  AlertTriangle,
  Sparkles,
  Activity,
  Target,
} from "lucide-react";
import { useMonth } from "@/lib/expresso/month-context";
import { volumeFor, fmtVolume } from "@/lib/expresso/volumes";
import { isValidComment } from "@/lib/expresso/sentiment";

function fmtBr(n: number, digits = 2): string {
  return n.toLocaleString("pt-BR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Visão Geral · Painel EXPRESSO" },
      {
        name: "description",
        content:
          "Visão Geral: indicadores e informações do Painel Executivo de Monitoramento das Avaliações no EXPRESSO, Governo de Goiás.",
      },
      { property: "og:title", content: "Visão Geral · Painel EXPRESSO" },
      {
        property: "og:description",
        content:
          "Visão Geral: indicadores e informações do Painel Executivo de Monitoramento das Avaliações no EXPRESSO, Governo de Goiás.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: VisaoGeral,
});

function VisaoGeral() {
  const { data, isLoading } = useDataset();
  const evals = useEvaluations();
  const { month } = useMonth();
  if (isLoading || !data) return <LoadingState />;
  const channels: Channel[] = ["vapt", "balcao", "web_nao_logado", "web_logado", "app", "whatsapp"];
  const totalVolume = channels.reduce((s, c) => s + volumeFor(c, month), 0);
  const taxa = totalVolume > 0 ? (evals.length / totalVolume) * 100 : null;

  const general = npsGeneral(evals);
  const channelNps = computeNps(evals.map((e) => e.channelScore));
  const serviceNps = computeNps(evals.map((e) => e.serviceScore));

  const perChannel = channels.map((c) => {
    const sub = evals.filter((e) => e.channel === c);
    return { channel: c, total: sub.length, nps: npsGeneral(sub) };
  });
  const ranked = [...perChannel].filter((p) => p.total > 0).sort((a, b) => b.nps.nps - a.nps.nps);
  const best = ranked[0];
  const worst = ranked[ranked.length - 1];

  const allImp = rankCriteria(evals, "imp");
  const allHigh = rankCriteria(evals, "high");

  const channelChart = perChannel
    .filter((p) => p.total > 0)
    .map((p) => ({
      name: CHANNEL_SHORT[p.channel],
      avaliacoes: p.total,
      nps: Number(p.nps.nps.toFixed(2)),
    }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Visão Executiva Consolidada"
        description="Resumo gerencial de todas as avaliações recebidas pelos canais do Programa EXPRESSO."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <KpiCard
          label="Total de avaliações"
          value={evals.length.toLocaleString("pt-BR")}
          icon={Users}
          tone="primary"
        />
        <KpiCard
          label="Atendimentos + Acessos"
          value={fmtVolume(totalVolume)}
          hint="Base para a taxa de participação"
          icon={Activity}
        />
        <KpiCard
          label="Taxa de participação"
          value={taxa != null ? `${fmtBr(taxa, 3)}%` : "—"}
          hint="Avaliações ÷ Atendimentos+Acessos"
          icon={Target}
          tone="warning"
        />
        <KpiCard
          label="NPS geral consolidado"
          value={formatNps(general.nps)}
          hint={<ZoneBadge zone={general.zone} />}
          icon={Award}
          tone="gold"
        />
        <KpiCard
          label="Comentários recebidos"
          value={evals.filter((e) => isValidComment(e.comment)).length.toLocaleString("pt-BR")}
          icon={MessageSquare}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <NpsGauge nps={channelNps} label="NPS Atendimento / Canal" />
        <NpsGauge nps={serviceNps} label="NPS Serviço prestado" />
        <NpsGauge nps={general} label="NPS Geral" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Canal de melhor desempenho"
          value={best ? CHANNEL_SHORT[best.channel] : "—"}
          hint={best ? `${formatNps(best.nps.nps)} · ${best.total} aval.` : ""}
          icon={TrendingUp}
          tone="success"
        />
        <KpiCard
          label="Canal a observar"
          value={worst && worst !== best ? CHANNEL_SHORT[worst.channel] : "—"}
          hint={worst && worst !== best ? `${formatNps(worst.nps.nps)} · ${worst.total} aval.` : ""}
          icon={AlertTriangle}
          tone="warning"
        />
        <KpiCard
          label="Principal ponto de melhoria"
          value={<span className="text-base leading-tight">{allImp[0]?.label ?? "—"}</span>}
          hint={allImp[0] ? `${allImp[0].count} marcações` : ""}
          icon={Target}
          tone="danger"
        />
        <KpiCard
          label="Principal ponto de destaque"
          value={<span className="text-base leading-tight">{allHigh[0]?.label ?? "—"}</span>}
          hint={allHigh[0] ? `${allHigh[0].count} marcações` : ""}
          icon={Sparkles}
          tone="gold"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Section title="Avaliações por canal" subtitle="Volume captado em cada canal">
          <VerticalBars
            data={channelChart}
            dataKey="avaliacoes"
            xKey="name"
            color="var(--primary)"
          />
        </Section>
        <Section title="NPS por canal" subtitle="Comparativo executivo de desempenho">
          <VerticalBars data={channelChart} dataKey="nps" xKey="name" color="var(--gold)" />
        </Section>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Section
          title="Top pontos de melhoria"
          subtitle="Critérios mais sinalizados pelos cidadãos"
        >
          <HorizontalBars data={allImp.slice(0, 10)} color="var(--destructive)" />
        </Section>
        <Section title="Top pontos de destaque" subtitle="O que os cidadãos mais elogiaram">
          <HorizontalBars data={allHigh.slice(0, 10)} color="var(--success)" />
        </Section>
      </div>

      <Section title="Resumo por canal" subtitle="Visão consolidada de todos os canais avaliados">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="py-2 pr-3">Canal</th>
                <th className="py-2 pr-3">Avaliações</th>
                <th className="py-2 pr-3">NPS Canal</th>
                <th className="py-2 pr-3">NPS Serviço</th>
                <th className="py-2 pr-3">NPS Geral</th>
                <th className="py-2 pr-3">Zona</th>
              </tr>
            </thead>
            <tbody>
              {perChannel.map((p) => {
                const c = npsFromEvals(
                  evals.filter((e) => e.channel === p.channel),
                  "channelScore",
                );
                const s = npsFromEvals(
                  evals.filter((e) => e.channel === p.channel),
                  "serviceScore",
                );
                return (
                  <tr key={p.channel} className="border-b border-border/60 last:border-0">
                    <td className="py-2.5 pr-3 font-medium">{CHANNEL_LABEL[p.channel]}</td>
                    <td className="py-2.5 pr-3">{p.total.toLocaleString("pt-BR")}</td>
                    <td className="py-2.5 pr-3">{c.total ? formatNps(c.nps) : "—"}</td>
                    <td className="py-2.5 pr-3">{s.total ? formatNps(s.nps) : "—"}</td>
                    <td className="py-2.5 pr-3 font-semibold">
                      {p.nps.total ? formatNps(p.nps.nps) : "—"}
                    </td>
                    <td className="py-2.5 pr-3">
                      {p.nps.total ? <ZoneBadge zone={p.nps.zone} /> : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}
