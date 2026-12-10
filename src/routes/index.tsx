import { createFileRoute } from "@tanstack/react-router";
import { useDataset, useEvaluations } from "@/lib/expresso/store";
import { computeNps, formatNps, isLowSample, LOW_SAMPLE_MAX } from "@/lib/expresso/nps";
import { fmtInt, fmtPct } from "@/lib/expresso/format";
import { CHANNEL_LABEL, CHANNEL_SHORT, type Channel } from "@/lib/expresso/types";
import { KpiCard } from "@/components/expresso/KpiCard";
import { NpsGauge } from "@/components/expresso/NpsGauge";
import { Section, PageHeader, LoadingState } from "@/components/expresso/Section";
import { HorizontalBars, VerticalBars } from "@/components/expresso/Charts";
import { ZoneBadge, LowSampleBadge } from "@/components/expresso/ZoneBadge";
import {
  rankCriteria,
  npsGeneral,
  npsFromEvals,
  usePreviousPeriod,
  deltaPoints,
  deltaPercent,
} from "@/lib/expresso/store";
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
  const prev = usePreviousPeriod();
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
  // Ranking só com canais de amostra suficiente (> ${LOW_SAMPLE_MAX} avaliações): evita eleger
  // "melhor canal" um canal com poucas respostas (ex.: 41 avaliações e NPS +100).
  const ranked = perChannel
    .filter((p) => p.total > LOW_SAMPLE_MAX)
    .sort((a, b) => b.nps.nps - a.nps.nps);
  const excluded = perChannel.filter((p) => p.total > 0 && isLowSample(p.total));
  const best = ranked[0];
  const worst = ranked.length > 1 ? ranked[ranked.length - 1] : undefined;

  const allImp = rankCriteria(evals, "imp");
  const allHigh = rankCriteria(evals, "high");

  const channelChart = perChannel
    .filter((p) => p.total > 0)
    .map((p) => ({
      name: CHANNEL_SHORT[p.channel],
      avaliacoes: p.total,
      nps: Number(p.nps.nps.toFixed(2)),
    }));

  // Período anterior (comparação)
  const prevEvals = prev?.evals ?? [];
  const prevGeneral = prev ? npsGeneral(prevEvals) : null;
  const prevChannelNps = prev ? computeNps(prevEvals.map((e) => e.channelScore)) : null;
  const prevServiceNps = prev ? computeNps(prevEvals.map((e) => e.serviceScore)) : null;
  const prevVolume = prev ? channels.reduce((s, c) => s + volumeFor(c, prev.filter), 0) : 0;
  const prevTaxa = prev && prevVolume > 0 ? (prevEvals.length / prevVolume) * 100 : null;
  const prevComments = prev ? prevEvals.filter((e) => isValidComment(e.comment)).length : 0;
  const comments = evals.filter((e) => isValidComment(e.comment)).length;
  const dl = prev?.label;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Visão Executiva Consolidada"
        description="Resumo gerencial de todas as avaliações recebidas pelos canais do Programa EXPRESSO."
      />

      {/* Grade única de 4 colunas: todos os cartões têm a mesma largura e altura mínima. */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="NPS geral consolidado"
          value={formatNps(general.nps)}
          hint={<ZoneBadge zone={general.zone} onDark />}
          icon={Award}
          tone="primary"
          delta={prevGeneral ? deltaPoints(general.nps, prevGeneral.nps) : null}
          deltaLabel={dl}
        />
        <KpiCard
          label="Total de avaliações"
          value={fmtInt(evals.length)}
          hint="Todas as avaliações do período"
          icon={Users}
          delta={prev ? deltaPercent(evals.length, prevEvals.length) : null}
          deltaLabel={dl}
        />
        <KpiCard
          label="Taxa de participação"
          value={taxa != null ? fmtPct(taxa, 3) : "—"}
          hint={`Avaliações ÷ ${fmtVolume(totalVolume)} atendimentos e acessos`}
          icon={Target}
          delta={taxa != null && prevTaxa != null ? deltaPoints(taxa, prevTaxa, "pp") : null}
          deltaLabel={dl}
        />
        <KpiCard
          label="Comentários recebidos"
          value={fmtInt(comments)}
          hint="Comentários válidos dos cidadãos"
          icon={MessageSquare}
          delta={prev ? deltaPercent(comments, prevComments) : null}
          deltaLabel={dl}
        />

        <NpsGauge
          nps={channelNps}
          label="NPS Atendimento / Canal"
          className="sm:col-span-2"
          delta={prevChannelNps ? deltaPoints(channelNps.nps, prevChannelNps.nps) : null}
        />
        <NpsGauge
          nps={serviceNps}
          label="NPS Serviço prestado"
          className="sm:col-span-2"
          delta={prevServiceNps ? deltaPoints(serviceNps.nps, prevServiceNps.nps) : null}
        />

        <KpiCard
          label="Canal de melhor desempenho"
          value={best ? CHANNEL_SHORT[best.channel] : "—"}
          valueKind="title"
          hint={
            best
              ? `${formatNps(best.nps.nps)} · ${fmtInt(best.total)} aval.`
              : "Sem amostra suficiente"
          }
          icon={TrendingUp}
          tone="success"
        />
        <KpiCard
          label="Canal a observar"
          value={worst ? CHANNEL_SHORT[worst.channel] : "—"}
          valueKind="title"
          hint={
            worst
              ? `${formatNps(worst.nps.nps)} · ${fmtInt(worst.total)} aval.`
              : "Sem amostra suficiente"
          }
          icon={AlertTriangle}
          tone="warning"
        />
        <KpiCard
          label="Principal ponto de melhoria"
          value={allImp[0]?.label ?? "—"}
          valueKind="text"
          hint={allImp[0] ? `${fmtInt(allImp[0].count)} marcações` : ""}
          icon={Target}
          tone="danger"
        />
        <KpiCard
          label="Principal ponto de destaque"
          value={allHigh[0]?.label ?? "—"}
          valueKind="text"
          hint={allHigh[0] ? `${fmtInt(allHigh[0].count)} marcações` : ""}
          icon={Sparkles}
          tone="success"
        />
      </div>
      {excluded.length > 0 && (
        <p className="-mt-3 text-xs text-muted-foreground">
          O ranking de canais considera apenas canais com mais de {LOW_SAMPLE_MAX} avaliações. Fora
          do ranking:{" "}
          {excluded.map((p) => `${CHANNEL_SHORT[p.channel]} (${fmtInt(p.total)})`).join(", ")}.
        </p>
      )}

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
                <th className="py-2 pr-3 text-right">Avaliações</th>
                <th className="py-2 pr-3 text-right">NPS Canal</th>
                <th className="py-2 pr-3 text-right">NPS Serviço</th>
                <th className="py-2 pr-3 text-right">NPS Geral</th>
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
                  <tr
                    key={p.channel}
                    className="border-b border-border last:border-0 odd:bg-muted/50"
                  >
                    <td className="py-2.5 pr-3 font-medium">{CHANNEL_LABEL[p.channel]}</td>
                    <td className="tabular py-2.5 pr-3 text-right">{fmtInt(p.total)}</td>
                    <td className="tabular py-2.5 pr-3 text-right">
                      {c.total ? formatNps(c.nps) : "—"}
                    </td>
                    <td className="tabular py-2.5 pr-3 text-right">
                      {s.total ? formatNps(s.nps) : "—"}
                    </td>
                    <td className="tabular py-2.5 pr-3 text-right font-semibold">
                      {p.nps.total ? formatNps(p.nps.nps) : "—"}
                    </td>
                    <td className="py-2.5 pr-3">
                      {p.nps.total ? (
                        <span className="inline-flex items-center gap-2">
                          <ZoneBadge zone={p.nps.zone} />
                          {isLowSample(p.total) && <LowSampleBadge />}
                        </span>
                      ) : (
                        "—"
                      )}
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
