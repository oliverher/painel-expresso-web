import { fmtDec, fmtPct } from "@/lib/expresso/format";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  LabelList,
} from "recharts";
import type { NpsResult } from "@/lib/expresso/nps";

const C = {
  detrator: "oklch(0.58 0.22 27)",
  neutro: "oklch(0.72 0.18 55)",
  promotor: "oklch(0.55 0.15 148)",
};

export function NpsDistribution({ nps, height = 220 }: { nps: NpsResult; height?: number }) {
  const data = [
    { name: "Detratores (0-6)", value: nps.detractors, fill: C.detrator },
    { name: "Neutros (7-8)", value: nps.neutrals, fill: C.neutro },
    { name: "Promotores (9-10)", value: nps.promoters, fill: C.promotor },
  ];
  const fmt = (n: number) => n.toLocaleString("pt-BR");
  const pct = (n: number) => fmtDec(nps.total ? (n / nps.total) * 100 : 0);
  return (
    <div className="flex flex-col items-stretch gap-4 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <ResponsiveContainer width="100%" height={height}>
          <PieChart>
            <Pie data={data} dataKey="value" innerRadius={55} outerRadius={85} paddingAngle={2}>
              {data.map((d, i) => (
                <Cell key={i} fill={d.fill} />
              ))}
            </Pie>
            <Tooltip formatter={(v: any) => `${v} avaliações`} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="w-full shrink-0 sm:w-56">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border text-left text-[10px] uppercase tracking-wide text-muted-foreground">
              <th className="py-1.5 pr-2 font-medium">Faixa</th>
              <th className="py-1.5 pr-2 text-right font-medium">Aval.</th>
              <th className="py-1.5 text-right font-medium">%</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-border/60">
              <td className="py-1.5 pr-2">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="inline-block h-2 w-2 rounded-full"
                    style={{ background: C.detrator }}
                  />
                  0 a 6
                </span>
              </td>
              <td className="py-1.5 pr-2 text-right font-semibold">{fmt(nps.detractors)}</td>
              <td className="py-1.5 text-right text-muted-foreground">{pct(nps.detractors)}%</td>
            </tr>
            <tr className="border-b border-border/60">
              <td className="py-1.5 pr-2">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="inline-block h-2 w-2 rounded-full"
                    style={{ background: C.neutro }}
                  />
                  7 e 8
                </span>
              </td>
              <td className="py-1.5 pr-2 text-right font-semibold">{fmt(nps.neutrals)}</td>
              <td className="py-1.5 text-right text-muted-foreground">{pct(nps.neutrals)}%</td>
            </tr>
            <tr className="border-b border-border/60">
              <td className="py-1.5 pr-2">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="inline-block h-2 w-2 rounded-full"
                    style={{ background: C.promotor }}
                  />
                  9 e 10
                </span>
              </td>
              <td className="py-1.5 pr-2 text-right font-semibold">{fmt(nps.promoters)}</td>
              <td className="py-1.5 text-right text-muted-foreground">{pct(nps.promoters)}%</td>
            </tr>
            <tr>
              <td className="py-1.5 pr-2 font-semibold">Total</td>
              <td className="py-1.5 pr-2 text-right font-semibold">{fmt(nps.total)}</td>
              <td className="py-1.5 text-right text-muted-foreground">100%</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function HorizontalBars({
  data,
  height = 320,
  color = "var(--primary)",
  showPct = true,
}: {
  data: { label: string; count: number; pct: number }[];
  height?: number;
  color?: string;
  showPct?: boolean;
}) {
  if (!data.length) return <EmptyChart label="Sem dados suficientes" />;
  const trimmed = data.slice(0, 12);
  return (
    <ResponsiveContainer width="100%" height={Math.max(height, trimmed.length * 32 + 40)}>
      <BarChart
        data={trimmed}
        layout="vertical"
        margin={{ left: 20, right: 40, top: 10, bottom: 10 }}
      >
        <CartesianGrid horizontal={false} stroke="oklch(0.92 0.01 145)" />
        <XAxis type="number" tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
        <YAxis
          type="category"
          dataKey="label"
          width={220}
          tick={{ fontSize: 11 }}
          stroke="var(--muted-foreground)"
        />
        <Tooltip
          formatter={(v: any, _n, p: any) => [`${v} (${fmtPct(p.payload.pct)})`, "Marcações"]}
        />
        <Bar dataKey="count" fill={color} radius={[0, 6, 6, 0]}>
          <LabelList
            dataKey={showPct ? "pct" : "count"}
            position="right"
            formatter={(v: any) => (showPct ? fmtPct(Number(v)) : v)}
            style={{ fill: "var(--muted-foreground)", fontSize: 11 }}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function VerticalBars({
  data,
  height = 280,
  color = "var(--primary)",
  dataKey = "value",
  xKey = "name",
}: {
  data: any[];
  height?: number;
  color?: string;
  dataKey?: string;
  xKey?: string;
}) {
  if (!data.length) return <EmptyChart label="Sem dados" />;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ left: 0, right: 10, top: 10, bottom: 10 }}>
        <CartesianGrid vertical={false} stroke="oklch(0.92 0.01 145)" />
        <XAxis dataKey={xKey} tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
        <YAxis tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
        <Tooltip />
        <Bar dataKey={dataKey} fill={color} radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function EmptyChart({ label = "Sem dados" }: { label?: string }) {
  return (
    <div className="flex h-32 items-center justify-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">
      {label}
    </div>
  );
}
