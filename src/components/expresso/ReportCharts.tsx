import { useMemo, useState } from "react";
import { fmtPct } from "@/lib/expresso/format";
import { formatNps } from "@/lib/expresso/nps";
import {
  ResponsiveContainer,
  ComposedChart,
  BarChart,
  LineChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  LabelList,
  ReferenceArea,
  ReferenceLine,
  Cell,
} from "recharts";

// Cores já utilizadas no painel para as faixas de nota
const FAIXA = {
  detrator: "oklch(0.58 0.22 27)",
  neutro: "oklch(0.72 0.18 55)",
  promotor: "oklch(0.55 0.15 148)",
};

const nf = (n: number) => n.toLocaleString("pt-BR");
const pf = (n: number) => `${fmtPct(n)}`;
const npsF = (n: number) => formatNps(n);

/** Uma linha mensal (ou de unidade) consolidada — mesma fonte de dados da tabela. */
export interface ChartRow {
  label: string;
  volume: number | null;
  total: number;
  attNps: number | null;
  svcNps: number | null;
  gerNps: number | null;
  promoterPct: number | null;
  neutralPct: number | null;
  detractorPct: number | null;
  promoters: number;
  neutrals: number;
  detractors: number;
}

export function participacao(total: number, volume: number | null): number | null {
  if (volume == null || volume <= 0) return null;
  return (total / volume) * 100;
}

export function NoChartData() {
  return (
    <div className="flex h-40 items-center justify-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">
      Não há dados disponíveis para os filtros selecionados.
    </div>
  );
}

function ChartCard({
  title,
  period,
  hint,
  children,
  className = "",
}: {
  title: string;
  period: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`chart-card rounded-2xl border border-border bg-card p-4 shadow-sm ${className}`}
    >
      <div className="mb-3">
        <h4 className="font-display text-sm font-bold text-primary-dark">{title}</h4>
        <p className="text-[11px] text-muted-foreground">Período: {period}</p>
      </div>
      {children}
      {hint && <p className="mt-2 text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

function Box({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-border bg-card/95 p-2 text-xs shadow-md">
      {children}
    </div>
  );
}

const axisProps = {
  tick: { fontSize: 11 },
  stroke: "var(--muted-foreground)",
} as const;

// Recharts só reconhece <XAxis> como filho direto; por isso usamos uma fábrica de props.
function monthAxis(count: number) {
  return {
    dataKey: "label",
    ...axisProps,
    interval: 0 as const,
    angle: count > 8 ? -35 : 0,
    textAnchor: count > 8 ? ("end" as const) : ("middle" as const),
    height: count > 8 ? 70 : 30,
    tickFormatter: (v: string) =>
      count > 6 ? String(v).replace(/^(\w{3})\w*\/(\d{4})$/, "$1/$2") : v,
  };
}

/** Gráfico 1 — Evolução dos Atendimentos / Acessos / Serviços Executados */
export function VolumeEvolutionChart({
  rows,
  volLabel,
  period,
}: {
  rows: ChartRow[];
  volLabel: string;
  period: string;
}) {
  const data = rows.filter((r) => r.volume != null);
  return (
    <ChartCard title={`Evolução dos ${volLabel}`} period={period}>
      {!data.length ? (
        <NoChartData />
      ) : (
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={data} margin={{ left: 8, right: 12, top: 8, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="oklch(0.92 0.01 145)" />
            <XAxis {...monthAxis(data.length)} />
            <YAxis {...axisProps} tickFormatter={(v: number) => nf(v)} width={70} />
            <Tooltip
              content={({ active, payload, label }) =>
                active && payload?.length ? (
                  <Box>
                    <div className="font-semibold">{label}</div>
                    <div>
                      {volLabel}: {nf(Number(payload[0].value))}
                    </div>
                  </Box>
                ) : null
              }
            />
            <Legend formatter={() => volLabel} wrapperStyle={{ fontSize: 11 }} />
            <Bar dataKey="volume" name={volLabel} fill="var(--primary)" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
}

/** Gráfico 2 — Avaliações + Taxa de participação */
export function ParticipationChart({
  rows,
  volLabel,
  period,
}: {
  rows: ChartRow[];
  volLabel: string;
  period: string;
}) {
  const data = rows.map((r) => ({ ...r, taxa: participacao(r.total, r.volume) }));
  const hasAny = data.some((d) => d.total > 0 || d.volume);
  return (
    <ChartCard
      title="Evolução das Avaliações e da Taxa de Participação"
      period={period}
      hint={`Taxa de participação = Avaliações ÷ ${volLabel} × 100.`}
    >
      {!hasAny ? (
        <NoChartData />
      ) : (
        <ResponsiveContainer width="100%" height={260}>
          <ComposedChart data={data} margin={{ left: 8, right: 12, top: 8, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="oklch(0.92 0.01 145)" />
            <XAxis {...monthAxis(data.length)} />
            <YAxis yAxisId="left" {...axisProps} tickFormatter={(v: number) => nf(v)} width={60} />
            <YAxis
              yAxisId="right"
              orientation="right"
              {...axisProps}
              tickFormatter={(v: number) => `${fmtPct(v)}`}
              width={62}
            />
            <Tooltip
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                const d: any = payload[0].payload;
                return (
                  <Box>
                    <div className="font-semibold">{label}</div>
                    <div>Avaliações: {nf(d.total)}</div>
                    <div>
                      {volLabel}: {d.volume == null ? "–" : nf(d.volume)}
                    </div>
                    <div>
                      Taxa de participação: {d.taxa == null ? "Não calculável" : pf(d.taxa)}
                    </div>
                  </Box>
                );
              }}
            />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar
              yAxisId="left"
              dataKey="total"
              name="Avaliações"
              fill="var(--primary)"
              radius={[6, 6, 0, 0]}
            />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="taxa"
              name="Taxa de participação (%)"
              stroke="var(--gold)"
              strokeWidth={2.5}
              dot={{ r: 3 }}
              connectNulls
            />
          </ComposedChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
}

/** Gráfico 3 — Evolução do NPS (3 séries + zonas de classificação ao fundo) */
export function NpsEvolutionChart({ rows, period }: { rows: ChartRow[]; period: string }) {
  const [hidden, setHidden] = useState<Record<string, boolean>>({});
  const hasAtt = rows.some((r) => r.attNps != null);
  const hasSvc = rows.some((r) => r.svcNps != null);
  const hasGer = rows.some((r) => r.gerNps != null);
  const toggle = (key: string) => setHidden((h) => ({ ...h, [key]: !h[key] }));

  const min = Math.min(
    0,
    ...rows.flatMap((r) => [r.attNps, r.svcNps, r.gerNps].filter((v): v is number => v != null)),
  );

  return (
    <ChartCard
      title="Evolução do NPS"
      period={period}
      hint="Zonas: Aperfeiçoamento (0–49,99) · Qualidade (50–74,99) · Excelência (75–100). Clique na legenda para ocultar/exibir séries."
    >
      {!hasGer && !hasAtt && !hasSvc ? (
        <NoChartData />
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={rows} margin={{ left: 8, right: 12, top: 8, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="oklch(0.92 0.01 145)" />
            <XAxis {...monthAxis(rows.length)} />
            <YAxis
              {...axisProps}
              domain={[Math.min(-10, Math.floor(min / 10) * 10), 100]}
              width={50}
            />
            <ReferenceArea y1={75} y2={100} fill="#A9D08E" fillOpacity={0.25} />
            <ReferenceArea y1={50} y2={75} fill="#E1EEDA" fillOpacity={0.5} />
            <ReferenceArea y1={0} y2={50} fill="#FFFF00" fillOpacity={0.15} />
            <ReferenceLine y={0} stroke="var(--muted-foreground)" strokeDasharray="3 3" />
            <Tooltip
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                const d: any = payload[0].payload;
                return (
                  <Box>
                    <div className="font-semibold">{label}</div>
                    {hasAtt && (
                      <div>NPS Atendimento: {d.attNps == null ? "—" : npsF(d.attNps)}</div>
                    )}
                    {hasSvc && <div>NPS Serviço: {d.svcNps == null ? "—" : npsF(d.svcNps)}</div>}
                    <div>NPS Geral: {d.gerNps == null ? "—" : npsF(d.gerNps)}</div>
                  </Box>
                );
              }}
            />
            <Legend
              wrapperStyle={{ fontSize: 11, cursor: "pointer" }}
              onClick={(e: any) => toggle(String(e.dataKey))}
            />
            {hasAtt && (
              <Line
                type="monotone"
                dataKey="attNps"
                name="NPS Atendimento"
                stroke="oklch(0.55 0.13 230)"
                strokeWidth={1.8}
                dot={{ r: 2.5 }}
                connectNulls
                hide={!!hidden.attNps}
              />
            )}
            {hasSvc && (
              <Line
                type="monotone"
                dataKey="svcNps"
                name="NPS Serviço"
                stroke="var(--gold)"
                strokeWidth={1.8}
                dot={{ r: 2.5 }}
                connectNulls
                hide={!!hidden.svcNps}
              />
            )}
            <Line
              type="monotone"
              dataKey="gerNps"
              name="NPS Geral"
              stroke="var(--primary)"
              strokeWidth={3.2}
              dot={{ r: 4 }}
              connectNulls
              hide={!!hidden.gerNps}
            />
          </LineChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
}

/** Gráfico 4 — Composição 100% por faixa de nota */
export function FaixaCompositionChart({ rows, period }: { rows: ChartRow[]; period: string }) {
  const data = rows.filter((r) => r.total > 0 && r.promoterPct != null);
  return (
    <ChartCard
      title="Composição das Avaliações por Faixa de Nota"
      period={period}
      hint="Detratores 0–6 · Neutros 7–8 · Promotores 9–10. Cada mês totaliza 100%."
    >
      {!data.length ? (
        <NoChartData />
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <BarChart
            data={data}
            stackOffset="expand"
            margin={{ left: 8, right: 12, top: 8, bottom: 0 }}
          >
            <CartesianGrid vertical={false} stroke="oklch(0.92 0.01 145)" />
            <XAxis {...monthAxis(data.length)} />
            <YAxis
              {...axisProps}
              tickFormatter={(v: number) => `${(v * 100).toFixed(0)}%`}
              width={50}
            />
            <Tooltip
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                const d: any = payload[0].payload;
                return (
                  <Box>
                    <div className="font-semibold">{label}</div>
                    <div>
                      Promotores: {pf(d.promoterPct)} ({nf(d.promoters)})
                    </div>
                    <div>
                      Neutros: {pf(d.neutralPct)} ({nf(d.neutrals)})
                    </div>
                    <div>
                      Detratores: {pf(d.detractorPct)} ({nf(d.detractors)})
                    </div>
                    <div className="mt-1 text-muted-foreground">
                      Total: {nf(d.total)} avaliações
                    </div>
                  </Box>
                );
              }}
            />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar dataKey="promoterPct" stackId="f" name="Promotores (9–10)" fill={FAIXA.promotor} />
            <Bar dataKey="neutralPct" stackId="f" name="Neutros (7–8)" fill={FAIXA.neutro} />
            <Bar dataKey="detractorPct" stackId="f" name="Detratores (0–6)" fill={FAIXA.detrator} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
}

/** Conjunto padrão de 4 gráficos (mensal por canal ou por unidade específica) */
export function MonthlyChartsGrid({
  rows,
  volLabel,
  period,
  heading,
}: {
  rows: ChartRow[];
  volLabel: string;
  period: string;
  heading?: string;
}) {
  const hasData = rows.some((r) => r.total > 0 || (r.volume ?? 0) > 0);
  if (!hasData) {
    return (
      <div className="mb-4">
        {heading && (
          <h3 className="mb-2 font-display text-base font-bold text-primary-dark">{heading}</h3>
        )}
        <NoChartData />
      </div>
    );
  }
  return (
    <div className="mb-6 space-y-4">
      {heading && <h3 className="font-display text-base font-bold text-primary-dark">{heading}</h3>}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <VolumeEvolutionChart rows={rows} volLabel={volLabel} period={period} />
        <ParticipationChart rows={rows} volLabel={volLabel} period={period} />
      </div>
      <NpsEvolutionChart rows={rows} period={period} />
      <FaixaCompositionChart rows={rows} period={period} />
    </div>
  );
}

// ---------------- Ranking por unidade ----------------

export type RankIndicator =
  "atendimentos" | "avaliacoes" | "participacao" | "attNps" | "svcNps" | "gerNps";

const RANK_LABEL: Record<RankIndicator, string> = {
  atendimentos: "Atendimentos",
  avaliacoes: "Avaliações",
  participacao: "Taxa de participação",
  attNps: "NPS Atendimento",
  svcNps: "NPS Serviço",
  gerNps: "NPS Geral",
};

export interface UnitRankRow {
  unit: string;
  atendimentos: number | null;
  total: number;
  attNps: number | null;
  svcNps: number | null;
  gerNps: number | null;
  promoterPct: number | null;
  neutralPct: number | null;
  detractorPct: number | null;
}

function valueOf(r: UnitRankRow, ind: RankIndicator): number | null {
  switch (ind) {
    case "atendimentos":
      return r.atendimentos;
    case "avaliacoes":
      return r.total;
    case "participacao":
      return participacao(r.total, r.atendimentos);
    case "attNps":
      return r.attNps;
    case "svcNps":
      return r.svcNps;
    case "gerNps":
      return r.gerNps;
  }
}

export function UnitRankingChart({
  rows,
  period,
  heading,
}: {
  rows: UnitRankRow[];
  period: string;
  heading: string;
}) {
  const [ind, setInd] = useState<RankIndicator>("gerNps");
  const [top, setTop] = useState<"10" | "20" | "all">("10");

  const { withData, noData } = useMemo(() => {
    const w = rows
      .map((r) => ({ ...r, value: valueOf(r, ind) }))
      .filter((r) => r.value != null) as (UnitRankRow & { value: number })[];
    w.sort((a, b) => b.value - a.value);
    const nd = rows.filter((r) => valueOf(r, ind) == null);
    return { withData: w, noData: nd };
  }, [rows, ind]);

  const limit = top === "all" ? withData.length : Number(top);
  const shown = withData.slice(0, limit);
  const isNps = ind === "attNps" || ind === "svcNps" || ind === "gerNps";
  const isPct = ind === "participacao";
  const fmtVal = (v: number) => (isNps ? npsF(v) : isPct ? pf(v) : nf(v));
  const height = Math.max(260, shown.length * 26 + 60);
  const scroll = top === "all" && shown.length > 22;

  return (
    <div className="chart-card mb-6 rounded-2xl border border-border bg-card p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h4 className="font-display text-sm font-bold text-primary-dark">{heading}</h4>
          <p className="text-[11px] text-muted-foreground">
            Ranking por {RANK_LABEL[ind]} · Período: {period}
          </p>
        </div>
        <div className="no-print flex flex-wrap items-end gap-3">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-muted-foreground">
              Indicador do ranking
            </label>
            <select
              value={ind}
              onChange={(e) => setInd(e.target.value as RankIndicator)}
              className="rounded-lg border border-border bg-card px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-primary/30"
            >
              {(Object.keys(RANK_LABEL) as RankIndicator[]).map((k) => (
                <option key={k} value={k}>
                  {RANK_LABEL[k]}
                </option>
              ))}
            </select>
          </div>
          <div className="inline-flex overflow-hidden rounded-lg border border-border">
            {(["10", "20", "all"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTop(t)}
                className={`px-3 py-1.5 text-sm ${top === t ? "bg-primary text-primary-foreground" : "bg-card"}`}
              >
                {t === "all" ? "Todas" : `Top ${t}`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {!shown.length ? (
        <NoChartData />
      ) : (
        <div className={scroll ? "max-h-[560px] overflow-y-auto" : ""}>
          <ResponsiveContainer width="100%" height={height}>
            <BarChart
              data={shown}
              layout="vertical"
              margin={{ left: 12, right: 60, top: 8, bottom: 8 }}
            >
              <CartesianGrid horizontal={false} stroke="oklch(0.92 0.01 145)" />
              <XAxis
                type="number"
                {...axisProps}
                tickFormatter={(v: number) => (isPct ? `${v.toFixed(0)}%` : nf(v))}
              />
              <YAxis
                type="category"
                dataKey="unit"
                width={210}
                tick={{ fontSize: 11 }}
                stroke="var(--muted-foreground)"
                interval={0}
              />
              {isNps && (
                <ReferenceLine x={0} stroke="var(--muted-foreground)" strokeDasharray="3 3" />
              )}
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const d: any = payload[0].payload;
                  const taxa = participacao(d.total, d.atendimentos);
                  return (
                    <Box>
                      <div className="font-semibold">{d.unit}</div>
                      <div>Atendimentos: {d.atendimentos == null ? "–" : nf(d.atendimentos)}</div>
                      <div>Avaliações: {nf(d.total)}</div>
                      <div>Taxa de participação: {taxa == null ? "Não calculável" : pf(taxa)}</div>
                      <div>NPS Atendimento: {d.attNps == null ? "—" : npsF(d.attNps)}</div>
                      <div>NPS Serviço: {d.svcNps == null ? "—" : npsF(d.svcNps)}</div>
                      <div>NPS Geral: {d.gerNps == null ? "—" : npsF(d.gerNps)}</div>
                    </Box>
                  );
                }}
              />
              <Legend formatter={() => RANK_LABEL[ind]} wrapperStyle={{ fontSize: 11 }} />
              <Bar
                dataKey="value"
                name={RANK_LABEL[ind]}
                radius={[0, 6, 6, 0]}
                fill="var(--primary)"
              >
                {shown.map((r, i) => (
                  <Cell key={i} fill={r.value < 0 ? FAIXA.detrator : "var(--primary)"} />
                ))}
                <LabelList
                  dataKey="value"
                  position="right"
                  formatter={(v: any) => fmtVal(Number(v))}
                  style={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {noData.length > 0 && (
        <p className="mt-3 text-[11px] text-muted-foreground">
          Sem dados ({noData.length}): {noData.map((r) => r.unit).join(", ")}
        </p>
      )}
    </div>
  );
}

// ---------------- Seletor de visualização ----------------

export type ViewMode = "table" | "charts" | "both";

export function ViewModeSelector({
  value,
  onChange,
}: {
  value: ViewMode;
  onChange: (v: ViewMode) => void;
}) {
  const opts: { v: ViewMode; label: string }[] = [
    { v: "table", label: "Tabela" },
    { v: "charts", label: "Gráficos" },
    { v: "both", label: "Tabela e gráficos" },
  ];
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-muted-foreground">Visualização</label>
      <div className="inline-flex overflow-hidden rounded-lg border border-border">
        {opts.map((o) => (
          <button
            key={o.v}
            onClick={() => onChange(o.v)}
            className={`px-3 py-2 text-sm ${value === o.v ? "bg-primary text-primary-foreground" : "bg-card"}`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
