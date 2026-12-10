import { createFileRoute } from "@tanstack/react-router";
import { useDataset, useEvaluations, npsGeneral, rankCriteria } from "@/lib/expresso/store";
import { formatNps } from "@/lib/expresso/nps";
import { Section, PageHeader, LoadingState } from "@/components/expresso/Section";
import { ZoneBadge } from "@/components/expresso/ZoneBadge";
import { CHANNEL_LABEL, CHANNEL_SHORT, type Channel } from "@/lib/expresso/types";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";

export const Route = createFileRoute("/comparativo")({
  head: () => ({
    meta: [
      { title: "Comparativo entre Canais · Painel EXPRESSO" },
      {
        name: "description",
        content:
          "Comparativo entre Canais: indicadores e informações do Painel Executivo de Monitoramento das Avaliações no EXPRESSO, Governo de Goiás.",
      },
      { property: "og:title", content: "Comparativo entre Canais · Painel EXPRESSO" },
      {
        property: "og:description",
        content:
          "Comparativo entre Canais: indicadores e informações do Painel Executivo de Monitoramento das Avaliações no EXPRESSO, Governo de Goiás.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ComparativoPage,
});

function ComparativoPage() {
  const { data, isLoading } = useDataset();
  const evals = useEvaluations();
  if (isLoading || !data) return <LoadingState />;
  const channels: Channel[] = ["vapt", "balcao", "web_nao_logado", "web_logado", "app", "whatsapp"];

  const summary = channels.map((c) => {
    const sub = evals.filter((e) => e.channel === c);
    const g = npsGeneral(sub);
    const imp = rankCriteria(sub, "imp")[0]?.label;
    const high = rankCriteria(sub, "high")[0]?.label;
    return {
      channel: c,
      name: CHANNEL_SHORT[c],
      total: sub.length,
      nps: Number(g.nps.toFixed(2)),
      detratores: Number(g.detractorPct.toFixed(2)),
      neutros: Number(g.neutralPct.toFixed(2)),
      promotores: Number(g.promoterPct.toFixed(2)),
      zone: g.zone,
      hasData: g.total > 0,
      imp,
      high,
    };
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Comparativo entre Canais"
        description="Contraste entre canais presenciais e digitais do EXPRESSO."
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Section title="Volume de avaliações por canal">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={summary}>
              <CartesianGrid vertical={false} stroke="oklch(0.92 0.01 145)" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="total" fill="var(--primary)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Section>
        <Section title="NPS Geral por canal">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={summary}>
              <CartesianGrid vertical={false} stroke="oklch(0.92 0.01 145)" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="nps" fill="var(--gold)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Section>
      </div>

      <Section title="Composição NPS por canal" subtitle="% de detratores / neutros / promotores">
        <ResponsiveContainer width="100%" height={320}>
          <BarChart data={summary}>
            <CartesianGrid vertical={false} stroke="oklch(0.92 0.01 145)" />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} unit="%" />
            <Tooltip />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar dataKey="detratores" stackId="a" fill="oklch(0.58 0.22 27)" />
            <Bar dataKey="neutros" stackId="a" fill="oklch(0.78 0.14 75)" />
            <Bar
              dataKey="promotores"
              stackId="a"
              fill="oklch(0.55 0.15 148)"
              radius={[6, 6, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </Section>

      <Section title="Resumo executivo">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="py-2 pr-3">Canal</th>
                <th className="py-2 pr-3">Aval.</th>
                <th className="py-2 pr-3">NPS</th>
                <th className="py-2 pr-3">Zona</th>
                <th className="py-2 pr-3">Top melhoria</th>
                <th className="py-2 pr-3">Top destaque</th>
              </tr>
            </thead>
            <tbody>
              {summary.map((s) => (
                <tr key={s.channel} className="border-b border-border/60 last:border-0">
                  <td className="py-2.5 pr-3 font-medium">{CHANNEL_LABEL[s.channel]}</td>
                  <td className="py-2.5 pr-3">{s.total.toLocaleString("pt-BR")}</td>
                  <td className="py-2.5 pr-3 font-semibold">
                    {s.hasData ? formatNps(s.nps) : "—"}
                  </td>
                  <td className="py-2.5 pr-3">{s.hasData ? <ZoneBadge zone={s.zone} /> : "—"}</td>
                  <td className="py-2.5 pr-3 text-xs text-muted-foreground">{s.imp ?? "—"}</td>
                  <td className="py-2.5 pr-3 text-xs text-muted-foreground">{s.high ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}
