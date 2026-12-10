import { useMemo, useState } from "react";
import {
  useChannelEvaluations,
  useDataset,
  npsFromEvals,
  npsGeneral,
  rankCriteria,
  groupBy,
} from "@/lib/expresso/store";
import { formatNps, isLowSample } from "@/lib/expresso/nps";
import type { Channel } from "@/lib/expresso/types";
import { KpiCard } from "./KpiCard";
import { NpsGauge } from "./NpsGauge";
import { Section, PageHeader, LoadingState } from "./Section";
import { HorizontalBars, NpsDistribution } from "./Charts";
import { ZoneBadge, LowSampleBadge } from "./ZoneBadge";
import { withExpresso } from "./Brand";
import {
  Search,
  Boxes,
  MessageSquare,
  Star,
  Award,
  AlertTriangle,
  Sparkles,
  Printer,
  Activity,
  Target,
  FileSpreadsheet,
  Building2,
} from "lucide-react";
import { exportToXlsx } from "@/lib/expresso/xlsx-export";
import { ORGAO_NAO_IDENTIFICADO } from "@/lib/expresso/servicos";

import { volumeFor, fmtVolume, VOLUME_LABEL } from "@/lib/expresso/volumes";
import { useMonth } from "@/lib/expresso/month-context";
import { useSort, SortHeader } from "./sortable";

type RangeFilter = "all" | "det" | "neu" | "pro";
const RANGE_LABEL: Record<RangeFilter, string> = {
  all: "Todas",
  det: "0 a 6",
  neu: "7 e 8",
  pro: "9 e 10",
};
const RANGE_NOTES: Record<RangeFilter, number[]> = {
  all: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  det: [0, 1, 2, 3, 4, 5, 6],
  neu: [7, 8],
  pro: [9, 10],
};

function countByNote(list: Array<{ serviceScore?: number }>): Record<number, number> {
  const counts: Record<number, number> = {
    0: 0,
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
    6: 0,
    7: 0,
    8: 0,
    9: 0,
    10: 0,
  };
  for (const e of list) {
    const s = e.serviceScore;
    if (s == null || isNaN(s)) continue;
    const n = Math.round(s);
    if (n >= 0 && n <= 10) counts[n] += 1;
  }
  return counts;
}

function noteColor(n: number): string {
  if (n <= 6) return "text-destructive";
  if (n <= 8) return "text-warning";
  return "text-success";
}

function escapeHtml(s: string) {
  return s.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );
}

export function DigitalPage({
  channel,
  title,
  source,
}: {
  channel: Channel;
  title: string;
  source: string;
}) {
  const { isLoading } = useDataset();
  const evals = useChannelEvaluations(channel);
  const { month } = useMonth();
  const volume = volumeFor(channel, month);
  const taxa = volume > 0 ? (evals.length / volume) * 100 : null;
  const [q, setQ] = useState("");
  const [range, setRange] = useState<RangeFilter>("all");
  const [orgaoFilter, setOrgaoFilter] = useState<string>("__all__");
  const hideZone = channel === "web_logado" || channel === "app" || channel === "whatsapp";
  if (isLoading) return <LoadingState />;

  const npsCh = npsFromEvals(evals, "channelScore");
  const npsServ = npsFromEvals(evals, "serviceScore");
  const general = npsGeneral(evals, "serviceScore");

  const byService = groupBy(evals, (e) => e.service);
  const serviceRows = useMemo(() => {
    return Array.from(byService.entries())
      .map(([service, list]) => {
        const c = npsFromEvals(list, "channelScore");
        const s = npsFromEvals(list, "serviceScore");
        const g = npsGeneral(list, "serviceScore");
        const imp = rankCriteria(list, "imp")[0]?.label;
        const high = rankCriteria(list, "high")[0]?.label;
        const notes = countByNote(list);
        const total = (Object.values(notes) as number[]).reduce((a, b) => a + b, 0);
        const orgao = list.find((e) => e.orgao)?.orgao ?? ORGAO_NAO_IDENTIFICADO;
        return { service, orgao, total, ch: c, sv: s, gen: g, imp, high, notes };
      })
      .sort((a, b) => b.total - a.total);
  }, [byService]);

  const orgaoOptions = useMemo(() => {
    const set = new Set<string>();
    for (const r of serviceRows) set.add(r.orgao);
    return Array.from(set).sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [serviceRows]);

  const notesInRange = RANGE_NOTES[range];

  const baseFiltered = serviceRows.filter((r) => {
    const matchQ = r.service?.toLowerCase().includes(q.toLowerCase());
    const matchOrg = orgaoFilter === "__all__" ? true : r.orgao === orgaoFilter;
    return matchQ && matchOrg;
  });
  const accessors = useMemo(() => {
    const rangeSum = (r: (typeof serviceRows)[number]) =>
      notesInRange.reduce((s, n) => s + (r.notes[n] || 0), 0);
    const base: Record<string, (r: (typeof serviceRows)[number]) => unknown> = {
      service: (r) => r.service ?? "",
      orgao: (r) => r.orgao ?? "",
      total: (r) => r.total,
      ch: (r) => (r.ch.total ? r.ch.nps : null),
      sv: (r) => (r.sv.total ? r.sv.nps : null),
      gen: (r) => (r.gen.total ? r.gen.nps : null),
      zone: (r) => r.gen.zone ?? "",
      rangeV: rangeSum,
      rangeP: (r) => (r.total > 0 ? (rangeSum(r) / r.total) * 100 : 0),
    };
    for (let n = 0; n <= 10; n++) base[`score${n}`] = (r) => r.notes[n] || 0;
    return base;
  }, [notesInRange]);
  const { sorted: filtered, key: sortKey, dir: sortDir, onSort } = useSort(baseFiltered, accessors);

  function handlePrintServices() {
    const fmtN = (n: number) => n.toLocaleString("pt-BR");
    const isAll = range === "all";
    const rangeLabel = RANGE_LABEL[range];
    const rangeColor =
      range === "det"
        ? "#b91c1c"
        : range === "neu"
          ? "#d97706"
          : range === "pro"
            ? "#15803d"
            : "#111";
    const headers = isAll
      ? [
          "Serviço",
          "Órgão responsável",
          "Avaliações",
          "NPS Canal",
          "NPS Serv.",
          "NPS Geral",
          ...(hideZone ? [] : ["Zona"]),
        ]
      : [
          "Serviço",
          "Órgão responsável",
          "Avaliações",
          ...notesInRange.map((n) => `Nota ${n}`),
          `Total ${rangeLabel}`,
          "% na faixa",
          "NPS Canal",
          "NPS Serv.",
          "NPS Geral",
        ];
    const rowsHtml = filtered
      .map((r) => {
        const orgTd = `<td>${escapeHtml(r.orgao ?? "—")}</td>`;
        if (isAll) {
          return `<tr><td>${escapeHtml(r.service ?? "—")}</td>${orgTd}<td>${fmtN(r.total)}</td><td>${r.ch.total ? formatNps(r.ch.nps) : "—"}</td><td>${r.sv.total ? formatNps(r.sv.nps) : "—"}</td><td><strong>${r.gen.total ? formatNps(r.gen.nps) : "—"}</strong></td>${hideZone ? "" : `<td>${r.gen.total ? r.gen.zone : "—"}</td>`}</tr>`;
        }
        const totalV = notesInRange.reduce((s, n) => s + (r.notes[n] || 0), 0);
        const pct = r.total > 0 ? (totalV / r.total) * 100 : 0;
        const noteTds = notesInRange
          .map(
            (n) =>
              `<td style="text-align:center;color:${rangeColor}">${fmtN(r.notes[n] || 0)}</td>`,
          )
          .join("");
        return `<tr><td>${escapeHtml(r.service ?? "—")}</td>${orgTd}<td>${fmtN(r.total)}</td>${noteTds}<td style="color:${rangeColor};font-weight:600">${fmtN(totalV)}</td><td style="color:${rangeColor}">${pct.toFixed(2)}%</td><td>${r.ch.total ? formatNps(r.ch.nps) : "—"}</td><td>${r.sv.total ? formatNps(r.sv.nps) : "—"}</td><td><strong>${r.gen.total ? formatNps(r.gen.nps) : "—"}</strong></td></tr>`;
      })
      .join("");
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(title)} — Tabela de serviços</title>
      <style>body{font-family:Inter,Arial,sans-serif;color:#111;margin:24px}h1{font-size:16px;margin:0 0 4px}h2{font-size:12px;margin:0 0 16px;color:#555;font-weight:500}table{width:100%;border-collapse:collapse;font-size:11px}th,td{text-align:left;padding:6px 8px;border-bottom:1px solid #ddd}th{background:#0f4c3a;color:#fff;font-size:10px;text-transform:uppercase;letter-spacing:.04em}tr{page-break-inside:avoid}</style>
      </head><body>
      <h1>${escapeHtml(title)} — Tabela de serviços</h1>
      <h2>Faixa: ${escapeHtml(rangeLabel)} · ${filtered.length} serviço(s)</h2>
      <table><thead><tr>${headers.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rowsHtml}</tbody></table>
      <script>window.onload=()=>{window.focus();window.print();setTimeout(()=>window.close(),300)}</script>
      </body></html>`;
    const w = window.open("", "_blank", "width=1024,height=768");
    if (!w) return;
    w.document.open();
    w.document.write(html);
    w.document.close();
  }

  const top = serviceRows[0];
  const bestServ = [...serviceRows]
    .filter((r) => r.gen.total > 5)
    .sort((a, b) => b.gen.nps - a.gen.nps)[0];
  const worstServ = [...serviceRows]
    .filter((r) => r.gen.total > 5)
    .sort((a, b) => a.gen.nps - b.gen.nps)[0];

  const chImp = rankCriteria(evals, "imp", "channel");
  const svImp = rankCriteria(evals, "imp", "service");
  const chHigh = rankCriteria(evals, "high", "channel");
  const svHigh = rankCriteria(evals, "high", "service");

  return (
    <div className="space-y-6">
      <PageHeader
        title={withExpresso(title)}
        description="Avaliações do canal digital e dos serviços prestados."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <KpiCard
          label="Total de avaliações"
          value={evals.length.toLocaleString("pt-BR")}
          icon={MessageSquare}
          tone="primary"
        />
        <KpiCard
          label={VOLUME_LABEL[channel]}
          value={fmtVolume(volume)}
          hint="Base para a taxa de participação"
          icon={Activity}
        />
        <KpiCard
          label="TAXA DE PARTICIPAÇÃO"
          value={
            taxa != null
              ? `${taxa.toLocaleString("pt-BR", { minimumFractionDigits: 3, maximumFractionDigits: 3 })}%`
              : "—"
          }
          hint="Avaliações ÷ acessos/serviços"
          icon={Target}
          tone="warning"
        />
        <KpiCard label="Aval. canal" value={npsCh.total.toLocaleString("pt-BR")} icon={Star} />
        <KpiCard label="Aval. serviço" value={npsServ.total.toLocaleString("pt-BR")} icon={Award} />
        <KpiCard
          label="Serviços avaliados"
          value={byService.size.toLocaleString("pt-BR")}
          icon={Boxes}
          tone="gold"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <NpsGauge nps={npsCh} label="NPS Canal Digital" />
        <NpsGauge nps={npsServ} label="NPS Serviço Prestado" />
        <NpsGauge nps={general} label="NPS Geral" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Serviço mais avaliado"
          value={<span className="text-base">{top?.service ?? "—"}</span>}
          hint={top ? `${top.total} avaliações` : ""}
          icon={Boxes}
        />
        <KpiCard
          label="Serviço com melhor NPS"
          value={<span className="text-base">{bestServ?.service ?? "—"}</span>}
          hint={bestServ ? formatNps(bestServ.gen.nps) : ""}
          icon={Award}
          tone="success"
        />
        <KpiCard
          label="Serviço com pior NPS"
          value={<span className="text-base">{worstServ?.service ?? "—"}</span>}
          hint={worstServ ? formatNps(worstServ.gen.nps) : ""}
          icon={AlertTriangle}
          tone="danger"
        />
        <KpiCard
          label="Principal destaque"
          value={<span className="text-base">{chHigh[0]?.label ?? svHigh[0]?.label ?? "—"}</span>}
          icon={Sparkles}
          tone="gold"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Section title="Distribuição das notas — Canal">
          <NpsDistribution nps={npsCh} />
        </Section>
        <Section title="Distribuição das notas — Serviço">
          <NpsDistribution nps={npsServ} />
        </Section>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Section title="Pontos de melhoria — Canal" subtitle="Critérios sinalizados em notas 0 a 6">
          <HorizontalBars data={chImp} color="var(--destructive)" />
        </Section>
        <Section
          title="Pontos de melhoria — Serviço"
          subtitle="Critérios sinalizados em notas 0 a 6"
        >
          <HorizontalBars data={svImp} color="var(--destructive)" />
        </Section>
        <Section title="Pontos de destaque — Canal" subtitle="O que mais agradou — notas 9 a 10">
          <HorizontalBars data={chHigh} color="var(--success)" />
        </Section>
        <Section title="Pontos de destaque — Serviço" subtitle="O que mais agradou — notas 9 a 10">
          <HorizontalBars data={svHigh} color="var(--success)" />
        </Section>
      </div>

      <Section
        title="Tabela de serviços"
        subtitle={
          range === "all"
            ? "Desempenho consolidado por serviço prestado"
            : `Detalhamento por nota — faixa ${RANGE_LABEL[range]}`
        }
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-input bg-background p-0.5">
              {(["all", "det", "neu", "pro"] as RangeFilter[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRange(r)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${range === r ? (r === "det" ? "bg-destructive text-destructive-foreground" : r === "neu" ? "bg-warning text-white" : r === "pro" ? "bg-success text-success-foreground" : "bg-primary text-primary-foreground") : "text-muted-foreground hover:text-foreground"}`}
                >
                  {RANGE_LABEL[r]}
                </button>
              ))}
            </div>
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Buscar serviço…"
                className="w-48 rounded-lg border border-input bg-background py-1.5 pl-8 pr-3 text-sm outline-none focus:border-primary"
              />
            </div>
            <div className="relative">
              <Building2 className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <select
                value={orgaoFilter}
                onChange={(e) => setOrgaoFilter(e.target.value)}
                className="w-56 appearance-none rounded-lg border border-input bg-background py-1.5 pl-8 pr-3 text-sm outline-none focus:border-primary"
                title="Filtrar por órgão responsável"
              >
                <option value="__all__">Todos os órgãos</option>
                {orgaoOptions.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => {
                const isAll = range === "all";
                const rangeLabel = RANGE_LABEL[range];
                const rows = filtered.map((r) => {
                  const base: Record<string, unknown> = {
                    Serviço: r.service ?? "",
                    "Órgão responsável": r.orgao ?? "",
                    Avaliações: r.total,
                  };
                  if (!isAll) {
                    for (const n of notesInRange) base[`Nota ${n}`] = r.notes[n] || 0;
                    const totalV = notesInRange.reduce((s, n) => s + (r.notes[n] || 0), 0);
                    const pct = r.total > 0 ? (totalV / r.total) * 100 : 0;
                    base[`Total ${rangeLabel}`] = totalV;
                    base["% na faixa"] = Number(pct.toFixed(2));
                  }
                  base["NPS Canal"] = r.ch.total ? Number(r.ch.nps.toFixed(2)) : "";
                  base["NPS Serviço"] = r.sv.total ? Number(r.sv.nps.toFixed(2)) : "";
                  base["NPS Geral"] = r.gen.total ? Number(r.gen.nps.toFixed(2)) : "";
                  if (isAll && !hideZone) base["Zona"] = r.gen.total ? r.gen.zone : "";
                  return base;
                });
                exportToXlsx({
                  baseName: `${title}-servicos-${rangeLabel}`,
                  sheets: [{ name: `Serviços — ${rangeLabel}`.slice(0, 31), rows }],
                });
              }}
              className="no-print inline-flex items-center gap-1.5 rounded-lg border border-input bg-background px-3 py-1.5 text-sm hover:bg-secondary"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" /> Exportar Excel
            </button>

            <button
              type="button"
              onClick={handlePrintServices}
              className="no-print inline-flex items-center gap-1.5 rounded-lg border border-input bg-background px-3 py-1.5 text-sm hover:bg-secondary"
            >
              <Printer className="h-3.5 w-3.5" /> Imprimir
            </button>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
              {range === "all" ? (
                <tr>
                  <SortHeader
                    label="Serviço"
                    sortKey="service"
                    activeKey={sortKey}
                    dir={sortDir}
                    onSort={onSort}
                  />
                  <SortHeader
                    label="Órgão responsável"
                    sortKey="orgao"
                    activeKey={sortKey}
                    dir={sortDir}
                    onSort={onSort}
                  />
                  <SortHeader
                    label="Avaliações"
                    sortKey="total"
                    activeKey={sortKey}
                    dir={sortDir}
                    onSort={onSort}
                  />
                  <SortHeader
                    label="NPS Canal"
                    sortKey="ch"
                    activeKey={sortKey}
                    dir={sortDir}
                    onSort={onSort}
                  />
                  <SortHeader
                    label="NPS Serv."
                    sortKey="sv"
                    activeKey={sortKey}
                    dir={sortDir}
                    onSort={onSort}
                  />
                  <SortHeader
                    label="NPS Geral"
                    sortKey="gen"
                    activeKey={sortKey}
                    dir={sortDir}
                    onSort={onSort}
                  />
                  {!hideZone && (
                    <SortHeader
                      label="Zona"
                      sortKey="zone"
                      activeKey={sortKey}
                      dir={sortDir}
                      onSort={onSort}
                    />
                  )}
                </tr>
              ) : (
                <tr>
                  <SortHeader
                    label="Serviço"
                    sortKey="service"
                    activeKey={sortKey}
                    dir={sortDir}
                    onSort={onSort}
                  />
                  <SortHeader
                    label="Órgão responsável"
                    sortKey="orgao"
                    activeKey={sortKey}
                    dir={sortDir}
                    onSort={onSort}
                  />
                  <SortHeader
                    label="Avaliações"
                    sortKey="total"
                    activeKey={sortKey}
                    dir={sortDir}
                    onSort={onSort}
                  />
                  {notesInRange.map((n) => (
                    <SortHeader
                      key={n}
                      label={`Nota ${n}`}
                      sortKey={`score${n}`}
                      activeKey={sortKey}
                      dir={sortDir}
                      onSort={onSort}
                      className={noteColor(n)}
                    />
                  ))}
                  <SortHeader
                    label={`Total ${RANGE_LABEL[range]}`}
                    sortKey="rangeV"
                    activeKey={sortKey}
                    dir={sortDir}
                    onSort={onSort}
                    className={
                      range === "det"
                        ? "text-destructive"
                        : range === "neu"
                          ? "text-warning"
                          : "text-success"
                    }
                  />
                  <SortHeader
                    label="% na faixa"
                    sortKey="rangeP"
                    activeKey={sortKey}
                    dir={sortDir}
                    onSort={onSort}
                  />
                  <SortHeader
                    label="NPS Canal"
                    sortKey="ch"
                    activeKey={sortKey}
                    dir={sortDir}
                    onSort={onSort}
                  />
                  <SortHeader
                    label="NPS Serv."
                    sortKey="sv"
                    activeKey={sortKey}
                    dir={sortDir}
                    onSort={onSort}
                  />
                  <SortHeader
                    label="NPS Geral"
                    sortKey="gen"
                    activeKey={sortKey}
                    dir={sortDir}
                    onSort={onSort}
                  />
                </tr>
              )}
            </thead>
            <tbody>
              {filtered.map((r) => {
                const totalV =
                  range === "all" ? 0 : notesInRange.reduce((s, n) => s + (r.notes[n] || 0), 0);
                const pct = range === "all" ? 0 : r.total > 0 ? (totalV / r.total) * 100 : 0;
                const cls =
                  range === "det"
                    ? "text-destructive"
                    : range === "neu"
                      ? "text-warning"
                      : range === "pro"
                        ? "text-success"
                        : "";
                return (
                  <tr
                    key={r.service}
                    className="border-b border-border/60 last:border-0 hover:bg-secondary/40"
                  >
                    <td className="py-2.5 pr-3 font-medium">{r.service ?? "—"}</td>
                    <td className="py-2.5 pr-3 text-muted-foreground">{r.orgao ?? "—"}</td>
                    <td className="py-2.5 pr-3">
                      <span className="inline-flex items-center gap-2">
                        {r.total.toLocaleString("pt-BR")}{" "}
                        {isLowSample(r.total) && <LowSampleBadge />}
                      </span>
                    </td>
                    {range === "all" ? (
                      <>
                        <td className="py-2.5 pr-3">{r.ch.total ? formatNps(r.ch.nps) : "—"}</td>
                        <td className="py-2.5 pr-3">{r.sv.total ? formatNps(r.sv.nps) : "—"}</td>
                        <td className="py-2.5 pr-3 font-semibold">
                          {r.gen.total ? formatNps(r.gen.nps) : "—"}
                        </td>
                        {!hideZone && (
                          <td className="py-2.5 pr-3">
                            {r.gen.total ? <ZoneBadge zone={r.gen.zone} /> : "—"}
                          </td>
                        )}
                      </>
                    ) : (
                      <>
                        {notesInRange.map((n) => (
                          <td key={n} className={`py-2.5 pr-3 text-center ${noteColor(n)}`}>
                            {(r.notes[n] || 0).toLocaleString("pt-BR")}
                          </td>
                        ))}
                        <td className={`py-2.5 pr-3 font-semibold ${cls}`}>
                          {totalV.toLocaleString("pt-BR")}
                        </td>
                        <td className={`py-2.5 pr-3 ${cls}`}>{pct.toFixed(2)}%</td>
                        <td className="py-2.5 pr-3">{r.ch.total ? formatNps(r.ch.nps) : "—"}</td>
                        <td className="py-2.5 pr-3">{r.sv.total ? formatNps(r.sv.nps) : "—"}</td>
                        <td className="py-2.5 pr-3 font-semibold">
                          {r.gen.total ? formatNps(r.gen.nps) : "—"}
                        </td>
                      </>
                    )}
                  </tr>
                );
              })}
              {!filtered.length && (
                <tr>
                  <td
                    colSpan={range === "all" ? (hideZone ? 6 : 7) : 6 + notesInRange.length + 3}
                    className="py-8 text-center text-muted-foreground"
                  >
                    Nenhum serviço
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}
