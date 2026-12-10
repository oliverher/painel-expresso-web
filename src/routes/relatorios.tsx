import { createFileRoute } from "@tanstack/react-router";
import { useDataset } from "@/lib/expresso/store";
import { Section, PageHeader, LoadingState } from "@/components/expresso/Section";
import { useMemo, useState } from "react";
import {
  CHANNEL_LABEL,
  CHANNEL_SHORT,
  ZONE_LABEL,
  type Channel,
  type Evaluation,
} from "@/lib/expresso/types";
import { formatNps } from "@/lib/expresso/nps";
import { groupBy, npsGeneral, npsFromEvals } from "@/lib/expresso/store";
import {
  useMonth,
  type MonthFilter,
  periodLabel as fmtPeriod,
  monthInFilter,
} from "@/lib/expresso/month-context";
import { VOLUME_LABEL, volumeFor, fmtVolume } from "@/lib/expresso/volumes";
import { atendimentosUnidade, unidadesComAtendimento } from "@/lib/expresso/atendimentos-unidade";
import {
  MonthlyChartsGrid,
  UnitRankingChart,
  ViewModeSelector,
  participacao,
  type ChartRow,
  type UnitRankRow,
  type ViewMode,
} from "@/components/expresso/ReportCharts";

import { Printer, FileSpreadsheet } from "lucide-react";
import { Expresso } from "@/components/expresso/Brand";
import { exportToXlsx } from "@/lib/expresso/xlsx-export";

export const Route = createFileRoute("/relatorios")({
  head: () => ({
    meta: [
      { title: "Relatórios · Painel EXPRESSO" },
      {
        name: "description",
        content:
          "Relatórios: indicadores e informações do Painel Executivo de Monitoramento das Avaliações no EXPRESSO, Governo de Goiás.",
      },
      { property: "og:title", content: "Relatórios · Painel EXPRESSO" },
      {
        property: "og:description",
        content:
          "Relatórios: indicadores e informações do Painel Executivo de Monitoramento das Avaliações no EXPRESSO, Governo de Goiás.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RelatoriosPage,
});

const CHANNELS: Channel[] = ["vapt", "balcao", "web_nao_logado", "web_logado", "app", "whatsapp"];
const MONTHS: { n: number; label: string }[] = [
  { n: 202501, label: "Janeiro/2025" },
  { n: 202502, label: "Fevereiro/2025" },
  { n: 202503, label: "Março/2025" },
  { n: 202504, label: "Abril/2025" },
  { n: 202505, label: "Maio/2025" },
  { n: 202506, label: "Junho/2025" },
  { n: 202507, label: "Julho/2025" },
  { n: 202508, label: "Agosto/2025" },
  { n: 202509, label: "Setembro/2025" },
  { n: 202510, label: "Outubro/2025" },
  { n: 202511, label: "Novembro/2025" },
  { n: 202512, label: "Dezembro/2025" },
  { n: 202601, label: "Janeiro/2026" },
  { n: 202602, label: "Fevereiro/2026" },
  { n: 202603, label: "Março/2026" },
  { n: 202604, label: "Abril/2026" },
  { n: 202605, label: "Maio/2026" },
  { n: 202606, label: "Junho/2026" },
  { n: 202607, label: "Julho/2026" },
  { n: 202608, label: "Agosto/2026" },
  { n: 202609, label: "Setembro/2026" },
  { n: 202610, label: "Outubro/2026" },
  { n: 202611, label: "Novembro/2026" },
];

type ReportKind = "channel" | "unit";
type UnitChannel = "vapt" | "balcao";

function periodLabel(m: MonthFilter) {
  return fmtPeriod(m);
}

function RelatoriosPage() {
  const { data, isLoading } = useDataset();
  const { month } = useMonth();
  const [kind, setKind] = useState<ReportKind>("channel");
  const [channel, setChannel] = useState<Channel>("vapt");
  const [unitChannel, setUnitChannel] = useState<UnitChannel>("vapt");
  const [fromM, setFromM] = useState<number>(MONTHS[0].n);
  const [toM, setToM] = useState<number>(MONTHS[MONTHS.length - 1].n);
  const [view, setView] = useState<ViewMode>("both");
  const [unitPick, setUnitPick] = useState<string>("all");

  const evals = data?.evaluations ?? [];
  const lo = Math.min(fromM, toM);
  const hi = Math.max(fromM, toM);
  const periodMonths = MONTHS.filter((m) => m.n >= lo && m.n <= hi);
  const periodFilter: MonthFilter = { kind: "range", from: lo, to: hi };
  const evalsPeriod = useMemo(
    () => evals.filter((e) => e.month != null && e.month >= lo && e.month <= hi),
    [evals, lo, hi],
  );
  const unitOptions = useMemo(() => {
    const set = new Set<string>();
    for (const e of evalsPeriod) if (e.channel === unitChannel && e.unit) set.add(e.unit);
    for (const u of unidadesComAtendimento(periodFilter, unitChannel)) set.add(u);
    return Array.from(set).sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [evalsPeriod, unitChannel, lo, hi]);
  const unitSel = unitPick !== "all" && unitOptions.includes(unitPick) ? unitPick : "all";

  if (isLoading || !data) return <LoadingState />;

  const periodText = `${MONTHS.find((m) => m.n === lo)?.label ?? lo} a ${MONTHS.find((m) => m.n === hi)?.label ?? hi}`;

  return (
    <div className="space-y-6">
      <div className="no-print">
        <PageHeader
          title="Relatórios"
          description="Visualize os relatórios na tela e use o botão Imprimir para gerar PDF (via diálogo de impressão do navegador)."
        />
      </div>

      <div className="no-print flex flex-wrap items-end gap-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-muted-foreground">
            Tipo de relatório
          </label>
          <div className="inline-flex overflow-hidden rounded-lg border border-border">
            <button
              onClick={() => setKind("channel")}
              className={`px-3 py-2 text-sm ${kind === "channel" ? "bg-primary text-primary-foreground" : "bg-card"}`}
            >
              Por Canal (mensal)
            </button>
            <button
              onClick={() => setKind("unit")}
              className={`px-3 py-2 text-sm ${kind === "unit" ? "bg-primary text-primary-foreground" : "bg-card"}`}
            >
              Tabela Executiva por Unidade
            </button>
          </div>
        </div>

        {kind === "channel" && (
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Canal</label>
            <select
              value={channel}
              onChange={(e) => setChannel(e.target.value as Channel)}
              className="rounded-lg border border-border bg-card px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/30"
            >
              {CHANNELS.map((c) => (
                <option key={c} value={c}>
                  {CHANNEL_LABEL[c]}
                </option>
              ))}
            </select>
          </div>
        )}

        {kind === "unit" && (
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">
              Canal presencial
            </label>
            <div className="inline-flex overflow-hidden rounded-lg border border-border">
              <button
                onClick={() => setUnitChannel("vapt")}
                className={`px-3 py-2 text-sm ${unitChannel === "vapt" ? "bg-primary text-primary-foreground" : "bg-card"}`}
              >
                Vapt Vupt
              </button>
              <button
                onClick={() => setUnitChannel("balcao")}
                className={`px-3 py-2 text-sm ${unitChannel === "balcao" ? "bg-primary text-primary-foreground" : "bg-card"}`}
              >
                Balcão
              </button>
            </div>
          </div>
        )}

        {kind === "unit" && (
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Unidade</label>
            <select
              value={unitSel}
              onChange={(e) => setUnitPick(e.target.value)}
              className="max-w-[240px] rounded-lg border border-border bg-card px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/30"
            >
              <option value="all">Todas as unidades</option>
              {unitOptions.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-medium text-muted-foreground">
            Competência inicial
          </label>
          <select
            value={fromM}
            onChange={(e) => setFromM(Number(e.target.value))}
            className="rounded-lg border border-border bg-card px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/30"
          >
            {MONTHS.map((m) => (
              <option key={m.n} value={m.n}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-muted-foreground">
            Competência final
          </label>
          <select
            value={toM}
            onChange={(e) => setToM(Number(e.target.value))}
            className="rounded-lg border border-border bg-card px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/30"
          >
            {MONTHS.map((m) => (
              <option key={m.n} value={m.n}>
                {m.label}
              </option>
            ))}
          </select>
        </div>

        <ViewModeSelector value={view} onChange={setView} />

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (kind === "channel") {
                const sub = evalsPeriod.filter((e) => e.channel === channel);
                const monthRows = periodMonths.map((m) => {
                  const list = sub.filter((e) => e.month === m.n);
                  const att = npsFromEvals(list, "channelScore");
                  const svc = npsFromEvals(list, "serviceScore");
                  const ger = npsGeneral(list);
                  const vol = volumeFor(channel, m.n);
                  const taxa = participacao(list.length, vol);
                  return {
                    Mês: m.label,
                    [VOLUME_LABEL[channel]]: vol,
                    Avaliações: list.length,
                    "Taxa de participação (%)":
                      taxa == null ? "Não calculável" : Number(taxa.toFixed(2)),
                    "NPS Atendimento": att.total ? Number(att.nps.toFixed(2)) : "",
                    "NPS Serviço": svc.total ? Number(svc.nps.toFixed(2)) : "",
                    "NPS Geral": ger.total ? Number(ger.nps.toFixed(2)) : "",
                    Zona: ger.total ? ZONE_LABEL[ger.zone] : "",
                    "% Promotores": Number(ger.promoterPct.toFixed(2)),
                    "% Neutros": Number(ger.neutralPct.toFixed(2)),
                    "% Detratores": Number(ger.detractorPct.toFixed(2)),
                  };
                });
                const att = npsFromEvals(sub, "channelScore");
                const svc = npsFromEvals(sub, "serviceScore");
                const ger = npsGeneral(sub);
                const volTot = volumeFor(channel, periodFilter);
                const taxaTot = participacao(sub.length, volTot);
                monthRows.push({
                  Mês: "TOTAL",
                  [VOLUME_LABEL[channel]]: volTot,
                  Avaliações: sub.length,
                  "Taxa de participação (%)":
                    taxaTot == null ? "Não calculável" : Number(taxaTot.toFixed(2)),
                  "NPS Atendimento": att.total ? Number(att.nps.toFixed(2)) : "",
                  "NPS Serviço": svc.total ? Number(svc.nps.toFixed(2)) : "",
                  "NPS Geral": ger.total ? Number(ger.nps.toFixed(2)) : "",
                  Zona: ger.total ? ZONE_LABEL[ger.zone] : "",
                  "% Promotores": Number(ger.promoterPct.toFixed(2)),
                  "% Neutros": Number(ger.neutralPct.toFixed(2)),
                  "% Detratores": Number(ger.detractorPct.toFixed(2)),
                });
                exportToXlsx({
                  baseName: `relatorio-nps-${CHANNEL_SHORT[channel]}-${periodText}`,
                  sheets: [{ name: CHANNEL_SHORT[channel].slice(0, 31), rows: monthRows }],
                });
              } else {
                const list = evalsPeriod.filter(
                  (e) =>
                    e.channel === unitChannel &&
                    e.unit &&
                    (unitSel === "all" || e.unit === unitSel),
                );
                const byUnit = groupBy(list, (e) => e.unit!);
                const rows = Array.from(byUnit.entries())
                  .map(([unit, l]) => {
                    const att = npsFromEvals(l, "channelScore");
                    const svc = npsFromEvals(l, "serviceScore");
                    const ger = npsGeneral(l);
                    const atd = atendimentosUnidade(unit, periodFilter, unitChannel);
                    const taxa = participacao(l.length, atd);
                    return {
                      Unidade: unit,
                      Atendimentos: atd == null ? "–" : atd,
                      Avaliações: l.length,
                      "Taxa de participação (%)":
                        taxa == null ? "Não calculável" : Number(taxa.toFixed(2)),
                      "NPS Atendimento": att.total ? Number(att.nps.toFixed(2)) : "",
                      "NPS Serviço": svc.total ? Number(svc.nps.toFixed(2)) : "",
                      "NPS Geral": ger.total ? Number(ger.nps.toFixed(2)) : "",
                      Zona: ger.total ? ZONE_LABEL[ger.zone] : "",
                      "% Promotores": Number(ger.promoterPct.toFixed(2)),
                      "% Neutros": Number(ger.neutralPct.toFixed(2)),
                      "% Detratores": Number(ger.detractorPct.toFixed(2)),
                      _sort: ger.total ? ger.nps : -101,
                    };
                  })
                  .sort((a, b) => b._sort - a._sort)
                  .map(({ _sort, ...r }) => r);

                exportToXlsx({
                  baseName: `tabela-executiva-${unitChannel === "vapt" ? "vapt-vupt" : "balcao"}-${periodText}`,
                  sheets: [{ name: unitChannel === "vapt" ? "Vapt Vupt" : "Balcão", rows }],
                });
              }
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-input bg-background px-3.5 py-2 text-sm font-semibold text-foreground transition hover:bg-secondary"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Exportar Excel
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-3.5 py-2 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
          >
            <Printer className="h-4 w-4" />
            Imprimir / Salvar PDF
          </button>
        </div>
      </div>

      <div className="print-area">
        <PrintHeader
          title={
            kind === "channel"
              ? `Relatório de NPS — ${CHANNEL_SHORT[channel]}`
              : `Tabela Executiva por Unidade — ${unitChannel === "vapt" ? "Vapt Vupt" : "Balcão"}${unitSel !== "all" ? ` · ${unitSel}` : ""}`
          }
          period={periodText}
        />
        {kind === "channel" ? (
          <ChannelMonthlyReport
            evals={evalsPeriod}
            channel={channel}
            months={periodMonths}
            periodText={periodText}
            periodFilter={periodFilter}
            view={view}
          />
        ) : (
          <UnitReport
            evals={evalsPeriod}
            channel={unitChannel}
            period={periodText}
            months={periodMonths}
            periodFilter={periodFilter}
            unitSel={unitSel}
            view={view}
          />
        )}
      </div>
    </div>
  );
}

function PrintHeader({ title, period }: { title: string; period: string }) {
  return (
    <header className="mb-4 border-b border-border pb-3">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
            Painel <Expresso /> · Governo de Goiás
          </div>
          <h2 className="font-display text-xl font-bold text-primary-dark">{title}</h2>
          <div className="text-xs text-muted-foreground">Período: {period}</div>
        </div>
        <div className="text-right text-[11px] text-muted-foreground">
          Gerado em {new Date().toLocaleString("pt-BR")}
        </div>
      </div>
    </header>
  );
}

// ---- Por Canal: Mês × NPS Atendimento / Serviço / Geral + Volume ----
function toChartRow(r: {
  label: string;
  volume: number | null;
  total: number;
  att: ReturnType<typeof npsGeneral>;
  svc: ReturnType<typeof npsGeneral>;
  ger: ReturnType<typeof npsGeneral>;
}): ChartRow {
  return {
    label: r.label,
    volume: r.volume,
    total: r.total,
    attNps: r.att.total ? r.att.nps : null,
    svcNps: r.svc.total ? r.svc.nps : null,
    gerNps: r.ger.total ? r.ger.nps : null,
    promoterPct: r.ger.total ? r.ger.promoterPct : null,
    neutralPct: r.ger.total ? r.ger.neutralPct : null,
    detractorPct: r.ger.total ? r.ger.detractorPct : null,
    promoters: r.ger.promoters,
    neutrals: r.ger.neutrals,
    detractors: r.ger.detractors,
  };
}

// ---- Por Canal: Mês × NPS Atendimento / Serviço / Geral + Volume ----
function ChannelMonthlyReport({
  evals,
  channel,
  months,
  periodText,
  periodFilter,
  view,
}: {
  evals: Evaluation[];
  channel: Channel;
  months: { n: number; label: string }[];
  periodText: string;
  periodFilter: MonthFilter;
  view: ViewMode;
}) {
  const volLabel = VOLUME_LABEL[channel];
  const rows = useMemo(() => {
    const sub = evals.filter((e) => e.channel === channel);
    const monthRows = months.map((m) => {
      const list = sub.filter((e) => e.month === m.n);
      return {
        label: m.label,
        volume: volumeFor(channel, m.n),
        total: list.length,
        att: npsFromEvals(list, "channelScore"),
        svc: npsFromEvals(list, "serviceScore"),
        ger: npsGeneral(list),
      };
    });
    monthRows.push({
      label: "TOTAL",
      volume: volumeFor(channel, periodFilter),
      total: sub.length,
      att: npsFromEvals(sub, "channelScore"),
      svc: npsFromEvals(sub, "serviceScore"),
      ger: npsGeneral(sub),
    });
    return monthRows;
  }, [evals, channel, months, periodFilter]);

  const chartRows = useMemo(() => rows.slice(0, -1).map(toChartRow), [rows]);

  return (
    <Section title={CHANNEL_LABEL[channel]} subtitle={`Evolução mensal — ${periodText}`}>
      {view !== "table" && (
        <MonthlyChartsGrid rows={chartRows} volLabel={volLabel} period={periodText} />
      )}

      {view !== "charts" && (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b-2 border-border bg-secondary/40 text-left">
                <Th>Mês</Th>
                <Th align="right">{volLabel}</Th>
                <Th align="right">Avaliações</Th>
                <Th align="right">NPS Atendimento</Th>
                <Th align="right">NPS Serviço</Th>
                <Th align="right">NPS Geral</Th>
                <Th>Zona</Th>
                <Th align="right">% Prom.</Th>
                <Th align="right">% Neutros</Th>
                <Th align="right">% Detrat.</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => {
                const isTotal = i === rows.length - 1;
                return (
                  <tr
                    key={r.label}
                    className={`border-b border-border ${isTotal ? "bg-primary/5 font-semibold" : "hover:bg-secondary/20"}`}
                  >
                    <Td>{r.label}</Td>
                    <Td align="right">{fmtVolume(r.volume)}</Td>
                    <Td align="right">{r.total.toLocaleString("pt-BR")}</Td>
                    <Td align="right">{r.att.total ? formatNps(r.att.nps) : "—"}</Td>
                    <Td align="right">{r.svc.total ? formatNps(r.svc.nps) : "—"}</Td>
                    <Td align="right">{r.ger.total ? formatNps(r.ger.nps) : "—"}</Td>
                    <Td>{r.ger.total ? ZONE_LABEL[r.ger.zone] : "—"}</Td>
                    <Td align="right">{r.ger.total ? `${r.ger.promoterPct.toFixed(2)}%` : "—"}</Td>
                    <Td align="right">{r.ger.total ? `${r.ger.neutralPct.toFixed(2)}%` : "—"}</Td>
                    <Td align="right">{r.ger.total ? `${r.ger.detractorPct.toFixed(2)}%` : "—"}</Td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {view !== "charts" && (
        <p className="mt-3 text-xs text-muted-foreground">
          {volLabel} = volume oficial do canal no mês. NPS Geral combina notas de atendimento e
          serviço. Zonas: Excelência (≥75), Qualidade (50–74), Aperfeiçoamento (0–49), Crítica
          (&lt;0).
        </p>
      )}
    </Section>
  );
}

// ---- Tabela Executiva por Unidade (Vapt / Balcão) ----
function UnitReport({
  evals,
  channel,
  period,
  months,
  periodFilter,
  unitSel,
  view,
}: {
  evals: Evaluation[];
  channel: UnitChannel;
  period: string;
  months: { n: number; label: string }[];
  periodFilter: MonthFilter;
  unitSel: string;
  view: ViewMode;
}) {
  const scoped = useMemo(
    () =>
      evals.filter(
        (e) => e.channel === channel && e.unit && (unitSel === "all" || e.unit === unitSel),
      ),
    [evals, channel, unitSel],
  );

  const rows = useMemo(() => {
    const byUnit = groupBy(scoped, (e) => e.unit!);
    return Array.from(byUnit.entries())
      .map(([unit, l]) => ({
        unit,
        total: l.length,
        att: npsFromEvals(l, "channelScore"),
        svc: npsFromEvals(l, "serviceScore"),
        ger: npsGeneral(l),
      }))
      .sort((a, b) => (b.ger.total ? b.ger.nps : -101) - (a.ger.total ? a.ger.nps : -101));
  }, [scoped]);

  const totals = useMemo(
    () => ({
      total: scoped.length,
      att: npsFromEvals(scoped, "channelScore"),
      svc: npsFromEvals(scoped, "serviceScore"),
      ger: npsGeneral(scoped),
    }),
    [scoped],
  );

  // Séries mensais da unidade selecionada (mesma base da tabela)
  const unitMonthly = useMemo<ChartRow[]>(() => {
    if (unitSel === "all") return [];
    return months.map((m) => {
      const list = scoped.filter((e) => e.month === m.n);
      return toChartRow({
        label: m.label,
        volume: atendimentosUnidade(unitSel, m.n, channel),
        total: list.length,
        att: npsFromEvals(list, "channelScore"),
        svc: npsFromEvals(list, "serviceScore"),
        ger: npsGeneral(list),
      });
    });
  }, [scoped, months, unitSel, channel]);

  // Ranking (todas as unidades) — inclui unidades apenas com atendimentos
  const rankRows = useMemo<UnitRankRow[]>(() => {
    if (unitSel !== "all") return [];
    const map = new Map<string, UnitRankRow>();
    for (const r of rows) {
      map.set(r.unit, {
        unit: r.unit,
        atendimentos: atendimentosUnidade(r.unit, periodFilter, channel),
        total: r.total,
        attNps: r.att.total ? r.att.nps : null,
        svcNps: r.svc.total ? r.svc.nps : null,
        gerNps: r.ger.total ? r.ger.nps : null,
        promoterPct: r.ger.total ? r.ger.promoterPct : null,
        neutralPct: r.ger.total ? r.ger.neutralPct : null,
        detractorPct: r.ger.total ? r.ger.detractorPct : null,
      });
    }
    for (const u of unidadesComAtendimento(periodFilter, channel)) {
      if (!map.has(u)) {
        map.set(u, {
          unit: u,
          atendimentos: atendimentosUnidade(u, periodFilter, channel),
          total: 0,
          attNps: null,
          svcNps: null,
          gerNps: null,
          promoterPct: null,
          neutralPct: null,
          detractorPct: null,
        });
      }
    }
    return Array.from(map.values());
  }, [rows, unitSel, periodFilter, channel]);

  const channelTitle = channel === "vapt" ? "Unidades Vapt Vupt" : "Postos do Balcão";
  const chartHeading = `${channel === "vapt" ? "EXPRESSO Loja – Vapt Vupt" : "EXPRESSO Balcão"}${unitSel !== "all" ? ` · ${unitSel}` : ""}`;

  if (!rows.length && !rankRows.length) {
    return (
      <Section title={channelTitle} subtitle={`Período: ${period}`}>
        <p className="text-sm text-muted-foreground">
          Nenhuma avaliação com unidade identificada no período selecionado.
        </p>
      </Section>
    );
  }

  return (
    <Section
      title={channelTitle}
      subtitle={
        unitSel === "all"
          ? `${rows.length} unidades · ordenadas por NPS Geral · Período: ${period}`
          : `${unitSel} · Período: ${period}`
      }
    >
      {view !== "table" &&
        (unitSel === "all" ? (
          <UnitRankingChart
            rows={rankRows}
            period={period}
            heading={`Ranking de unidades — ${chartHeading}`}
          />
        ) : (
          <MonthlyChartsGrid
            rows={unitMonthly}
            volLabel="Atendimentos"
            period={period}
            heading={chartHeading}
          />
        ))}

      {view !== "charts" && (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b-2 border-border bg-secondary/40 text-left">
                <Th>#</Th>
                <Th>Unidade</Th>
                <Th align="right">Aval.</Th>
                <Th align="right">NPS Atend.</Th>
                <Th align="right">NPS Serviço</Th>
                <Th align="right">NPS Geral</Th>
                <Th>Zona</Th>
                <Th align="right">% Prom.</Th>
                <Th align="right">% Neutros</Th>
                <Th align="right">% Detrat.</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.unit} className="border-b border-border hover:bg-secondary/20">
                  <Td>{i + 1}</Td>
                  <Td>{r.unit}</Td>
                  <Td align="right">{r.total.toLocaleString("pt-BR")}</Td>
                  <Td align="right">{r.att.total ? formatNps(r.att.nps) : "—"}</Td>
                  <Td align="right">{r.svc.total ? formatNps(r.svc.nps) : "—"}</Td>
                  <Td align="right">{r.ger.total ? formatNps(r.ger.nps) : "—"}</Td>
                  <Td>{r.ger.total ? ZONE_LABEL[r.ger.zone] : "—"}</Td>
                  <Td align="right">{r.ger.total ? `${r.ger.promoterPct.toFixed(2)}%` : "—"}</Td>
                  <Td align="right">{r.ger.total ? `${r.ger.neutralPct.toFixed(2)}%` : "—"}</Td>
                  <Td align="right">{r.ger.total ? `${r.ger.detractorPct.toFixed(2)}%` : "—"}</Td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-border bg-primary/5 font-semibold">
                <Td>—</Td>
                <Td>TOTAL ({rows.length} unid.)</Td>
                <Td align="right">{totals.total.toLocaleString("pt-BR")}</Td>
                <Td align="right">{totals.att.total ? formatNps(totals.att.nps) : "—"}</Td>
                <Td align="right">{totals.svc.total ? formatNps(totals.svc.nps) : "—"}</Td>
                <Td align="right">{totals.ger.total ? formatNps(totals.ger.nps) : "—"}</Td>
                <Td>{totals.ger.total ? ZONE_LABEL[totals.ger.zone] : "—"}</Td>
                <Td align="right">
                  {totals.ger.total ? `${totals.ger.promoterPct.toFixed(2)}%` : "—"}
                </Td>
                <Td align="right">
                  {totals.ger.total ? `${totals.ger.neutralPct.toFixed(2)}%` : "—"}
                </Td>
                <Td align="right">
                  {totals.ger.total ? `${totals.ger.detractorPct.toFixed(2)}%` : "—"}
                </Td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </Section>
  );
}

function Th({ children, align = "left" }: { children: React.ReactNode; align?: "left" | "right" }) {
  return (
    <th
      className={`px-3 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground ${align === "right" ? "text-right" : "text-left"}`}
    >
      {children}
    </th>
  );
}
function Td({ children, align = "left" }: { children: React.ReactNode; align?: "left" | "right" }) {
  return (
    <td className={`px-3 py-2 ${align === "right" ? "text-right tabular-nums" : "text-left"}`}>
      {children}
    </td>
  );
}
