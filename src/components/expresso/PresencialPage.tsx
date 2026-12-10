import { useMemo, useState } from "react";
import {
  useChannelEvaluations,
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
import { useDataset } from "@/lib/expresso/store";
import {
  Search,
  Building2,
  MessageSquare,
  Star,
  Award,
  AlertTriangle,
  Printer,
  Activity,
  Target,
  FileSpreadsheet,
} from "lucide-react";
import { exportToXlsx } from "@/lib/expresso/xlsx-export";

import { volumeFor, fmtVolume, VOLUME_LABEL } from "@/lib/expresso/volumes";
import {
  atendimentosUnidade,
  fmtAtendimentos,
  unidadesComAtendimento,
} from "@/lib/expresso/atendimentos-unidade";
import { useMonth } from "@/lib/expresso/month-context";
import { useSort, SortHeader } from "./sortable";

type RangeFilter = "all" | "det" | "neu" | "pro";

const RANGE_LABEL: Record<RangeFilter, string> = {
  all: "Todas",
  det: "0 a 6",
  neu: "7 e 8",
  pro: "9 e 10",
};

function escapeHtml(s: string) {
  return s.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );
}

export function PresencialPage({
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

  const npsAtt = npsFromEvals(evals, "channelScore");
  const npsServ = npsFromEvals(evals, "serviceScore");
  const general = npsGeneral(evals);

  const byUnit = groupBy(evals, (e) => e.unit);
  const unitRows = useMemo(() => {
    const rows = Array.from(byUnit.entries()).map(([unit, list]) => {
      const a = npsFromEvals(list, "channelScore");
      const s = npsFromEvals(list, "serviceScore");
      const g = npsGeneral(list);
      const scoreCounts: number[] = Array(11).fill(0);
      for (const e of list) {
        if (e.channelScore != null && e.channelScore >= 0 && e.channelScore <= 10) {
          scoreCounts[e.channelScore]++;
        }
      }
      return { unit, total: list.length, att: a, serv: s, gen: g, scoreCounts };
    });
    // Vapt Vupt: incluir unidades com atendimento no período mas sem avaliações,
    // para que não desapareçam da tabela executiva.
    if (channel === "vapt" || channel === "balcao") {
      const present = new Set(rows.map((r) => r.unit).filter((x): x is string => !!x));
      for (const unit of unidadesComAtendimento(month, channel)) {
        if (!present.has(unit)) {
          const empty = npsFromEvals([], "channelScore");
          rows.push({
            unit,
            total: 0,
            att: empty,
            serv: npsFromEvals([], "serviceScore"),
            gen: npsGeneral([]),
            scoreCounts: Array(11).fill(0),
          });
        }
      }
    }
    return rows.sort((x, y) => y.total - x.total);
  }, [byUnit, channel, month]);

  const SCORES_FOR_RANGE: Record<Exclude<RangeFilter, "all">, number[]> = {
    det: [0, 1, 2, 3, 4, 5, 6],
    neu: [7, 8],
    pro: [9, 10],
  };
  const rangeScores = range === "all" ? [] : SCORES_FOR_RANGE[range];

  const showAtendimentos = (channel === "vapt" || channel === "balcao") && range === "all";
  const baseFiltered = unitRows
    .filter((u) => u.unit?.toLowerCase().includes(q.toLowerCase()))
    .filter((u) => {
      if (channel !== "vapt" && channel !== "balcao") return true;
      if (u.total > 0) return true;
      const at = atendimentosUnidade(u.unit ?? null, month, channel);
      return at != null && at > 0;
    });
  const accessors = useMemo(() => {
    const base: Record<string, (r: (typeof unitRows)[number]) => unknown> = {
      unit: (r) => r.unit ?? "",
      total: (r) => r.total,
      atend: (r) => atendimentosUnidade(r.unit ?? null, month, channel),
      att: (r) => (r.att.total ? r.att.nps : null),
      serv: (r) => (r.serv.total ? r.serv.nps : null),
      gen: (r) => (r.gen.total ? r.gen.nps : null),
      zone: (r) => r.gen.zone ?? "",
      rangeV: (r) => (range === "all" ? 0 : rangeScores.reduce((s, n) => s + r.scoreCounts[n], 0)),
      rangeP: (r) =>
        range === "det"
          ? r.gen.detractorPct
          : range === "neu"
            ? r.gen.neutralPct
            : range === "pro"
              ? r.gen.promoterPct
              : 0,
    };
    for (let n = 0; n <= 10; n++) base[`score${n}`] = (r) => r.scoreCounts[n];
    return base;
  }, [range, month]);
  const {
    sorted: filteredUnits,
    key: sortKey,
    dir: sortDir,
    onSort,
  } = useSort(baseFiltered, accessors);

  const bestUnit = [...unitRows]
    .filter((u) => u.gen.total > 5)
    .sort((a, b) => b.gen.nps - a.gen.nps)[0];
  const worstUnit = [...unitRows]
    .filter((u) => u.gen.total > 5)
    .sort((a, b) => a.gen.nps - b.gen.nps)[0];
  const topUnit = unitRows[0];
  const allNps100 = unitRows.length > 0 && unitRows.every((u) => u.gen.nps >= 99.99);
  const isBalcao = channel === "balcao";

  const chanImp = rankCriteria(evals, "imp", "channel");
  const servImp = rankCriteria(evals, "imp", "service");
  const chanHigh = rankCriteria(evals, "high", "channel");
  const servHigh = rankCriteria(evals, "high", "service");

  function handlePrint() {
    const fmtN = (n: number) => n.toLocaleString("pt-BR");
    const isAll = range === "all";
    const rangeLabel = RANGE_LABEL[range];
    const headers = isAll
      ? showAtendimentos
        ? [
            "Unidade",
            "Avaliações",
            "Atendimentos",
            "NPS Atend.",
            "NPS Serviço",
            "NPS Geral",
            "Zona",
          ]
        : ["Unidade", "Avaliações", "NPS Atend.", "NPS Serviço", "NPS Geral", "Zona"]
      : [
          "Unidade",
          "Avaliações",
          ...rangeScores.map((n) => `Nota ${n}`),
          `Total ${rangeLabel}`,
          "% na faixa",
        ];
    const color = range === "det" ? "#b91c1c" : range === "pro" ? "#15803d" : "#d97706";
    const rowsHtml = filteredUnits
      .map((u) => {
        const avalCell = u.total > 0 ? fmtN(u.total) : "–";
        if (isAll) {
          const atendCell = showAtendimentos
            ? `<td>${escapeHtml(fmtAtendimentos(atendimentosUnidade(u.unit ?? null, month, channel)))}</td>`
            : "";
          return `<tr><td>${escapeHtml(u.unit ?? "—")}</td><td>${avalCell}</td>${atendCell}<td>${u.att.total ? formatNps(u.att.nps) : "—"}</td><td>${u.serv.total ? formatNps(u.serv.nps) : "—"}</td><td><strong>${u.gen.total ? formatNps(u.gen.nps) : "—"}</strong></td><td>${u.gen.total ? u.gen.zone : "—"}</td></tr>`;
        }
        const totalV = rangeScores.reduce((s, n) => s + u.scoreCounts[n], 0);
        const p = u.total > 0 ? (totalV / u.total) * 100 : 0;
        const scoreCells = rangeScores.map((n) => `<td>${fmtN(u.scoreCounts[n])}</td>`).join("");
        return `<tr><td>${escapeHtml(u.unit ?? "—")}</td><td>${avalCell}</td>${scoreCells}<td style="color:${color};font-weight:600">${fmtN(totalV)}</td><td style="color:${color}">${p.toFixed(2)}%</td></tr>`;
      })
      .join("");
    let totalRowHtml = "";
    if (channel === "vapt" || channel === "balcao") {
      const visibleUnits = new Set(
        filteredUnits.map((u) => u.unit).filter((x): x is string => !!x),
      );
      const consolidatedEvals = evals.filter((e) => e.unit != null && visibleUnits.has(e.unit));
      const totalAval = consolidatedEvals.length;
      if (isAll) {
        const att = npsFromEvals(consolidatedEvals, "channelScore");
        const srv = npsFromEvals(consolidatedEvals, "serviceScore");
        const gen = npsGeneral(consolidatedEvals);
        let atSum = 0,
          atAny = false;
        for (const u of filteredUnits) {
          const v = atendimentosUnidade(u.unit ?? null, month, channel);
          if (v != null) {
            atSum += v;
            atAny = true;
          }
        }
        const atendCell = showAtendimentos ? `<td>${atAny ? fmtN(atSum) : "–"}</td>` : "";
        totalRowHtml = `<tr style="border-top:2px solid #0f4c3a;background:#f5f5f5;font-weight:600"><td>TOTAL / CONSOLIDADO</td><td>${fmtN(totalAval)}</td>${atendCell}<td>${att.total ? formatNps(att.nps) : "—"}</td><td>${srv.total ? formatNps(srv.nps) : "—"}</td><td>${gen.total ? formatNps(gen.nps) : "—"}</td><td>${gen.total ? gen.zone : "—"}</td></tr>`;
      } else {
        const perScoreTotals = rangeScores.map((n) =>
          filteredUnits.reduce((s, u) => s + u.scoreCounts[n], 0),
        );
        const totalV = perScoreTotals.reduce((a, b) => a + b, 0);
        const p = totalAval > 0 ? (totalV / totalAval) * 100 : 0;
        const cells = perScoreTotals.map((t) => `<td>${fmtN(t)}</td>`).join("");
        totalRowHtml = `<tr style="border-top:2px solid #0f4c3a;background:#f5f5f5;font-weight:600"><td>TOTAL / CONSOLIDADO</td><td>${fmtN(totalAval)}</td>${cells}<td style="color:${color}">${fmtN(totalV)}</td><td style="color:${color}">${p.toFixed(2)}%</td></tr>`;
      }
    }

    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(title)} — Tabela executiva</title>
      <style>body{font-family:Inter,Arial,sans-serif;color:#111;margin:24px}h1{font-size:16px;margin:0 0 4px}h2{font-size:12px;margin:0 0 16px;color:#555;font-weight:500}table{width:100%;border-collapse:collapse;font-size:11px}th,td{text-align:left;padding:6px 8px;border-bottom:1px solid #ddd}th{background:#0f4c3a;color:#fff;font-size:10px;text-transform:uppercase;letter-spacing:.04em}tr{page-break-inside:avoid}</style>
      </head><body>
      <h1>${escapeHtml(title)} — Tabela executiva por unidade</h1>
      <h2>Faixa: ${escapeHtml(rangeLabel)} · ${filteredUnits.length} unidade(s)</h2>
      <table><thead><tr>${headers.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rowsHtml}${totalRowHtml}</tbody></table>
      <script>window.onload=()=>{window.focus();window.print();setTimeout(()=>window.close(),300)}</script>
      </body></html>`;
    const w = window.open("", "_blank", "width=1024,height=768");
    if (!w) return;
    w.document.open();
    w.document.write(html);
    w.document.close();
  }

  if (isLoading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <PageHeader
        title={withExpresso(title)}
        description="Avaliações presenciais do atendimento e do serviço prestado."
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
          hint="Avaliações ÷ atendimentos"
          icon={Target}
          tone="warning"
        />
        <KpiCard
          label="Aval. de atendimento"
          value={npsAtt.total.toLocaleString("pt-BR")}
          icon={Star}
        />
        <KpiCard
          label="Aval. de serviço"
          value={npsServ.total.toLocaleString("pt-BR")}
          icon={Award}
        />
        <KpiCard
          label="Unidades avaliadas"
          value={byUnit.size.toLocaleString("pt-BR")}
          icon={Building2}
          tone="gold"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <NpsGauge nps={npsAtt} label="NPS Atendimento" />
        <NpsGauge nps={npsServ} label="NPS Serviço" />
        <NpsGauge nps={general} label="NPS Geral" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Unidade com maior NPS"
          value={<span className="text-base">{bestUnit?.unit ?? "—"}</span>}
          hint={bestUnit ? `${formatNps(bestUnit.gen.nps)} · ${bestUnit.total} aval.` : ""}
          icon={Award}
          tone="success"
        />
        <KpiCard
          label="Unidade com menor NPS"
          value={
            isBalcao && allNps100 ? (
              <span className="text-sm">Todas as unidades obtiveram NPS 100%.</span>
            ) : (
              <span className="text-base">{worstUnit?.unit ?? "—"}</span>
            )
          }
          hint={
            isBalcao && allNps100
              ? ""
              : worstUnit
                ? `${formatNps(worstUnit.gen.nps)} · ${worstUnit.total} aval.`
                : ""
          }
          icon={AlertTriangle}
          tone={isBalcao && allNps100 ? "success" : "danger"}
        />
        <KpiCard
          label="Unidade mais avaliada"
          value={<span className="text-base">{topUnit?.unit ?? "—"}</span>}
          hint={topUnit ? `${topUnit.total} avaliações` : ""}
          icon={Building2}
        />
        <KpiCard
          label="Unidades sem amostra suficiente"
          value={unitRows.filter((u) => u.total > 0 && isLowSample(u.total)).length}
          hint="Menos de 50 avaliações"
          icon={AlertTriangle}
          tone="warning"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Section
          title="Distribuição das notas — Atendimento"
          subtitle="0–6 detratores · 7–8 neutros · 9–10 promotores"
        >
          <NpsDistribution nps={npsAtt} />
        </Section>
        <Section
          title="Distribuição das notas — Serviço"
          subtitle="0–6 detratores · 7–8 neutros · 9–10 promotores"
        >
          <NpsDistribution nps={npsServ} />
        </Section>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Section
          title="Pontos de melhoria — Atendimento"
          subtitle="Critérios sinalizados em notas 0 a 6"
        >
          <HorizontalBars data={chanImp} color="var(--destructive)" />
        </Section>
        <Section
          title="Pontos de melhoria — Serviço"
          subtitle="Critérios sinalizados em notas 0 a 6"
        >
          <HorizontalBars data={servImp} color="var(--destructive)" />
        </Section>
        <Section
          title="Pontos de destaque — Atendimento"
          subtitle="O que mais agradou — notas 9 a 10"
        >
          <HorizontalBars data={chanHigh} color="var(--success)" />
        </Section>
        <Section title="Pontos de destaque — Serviço" subtitle="O que mais agradou — notas 9 a 10">
          <HorizontalBars data={servHigh} color="var(--success)" />
        </Section>
      </div>

      <Section
        title="Tabela executiva por unidade"
        subtitle={
          range === "all"
            ? "Ordenada por volume de avaliações"
            : `Quantitativo de avaliações na faixa ${RANGE_LABEL[range]}`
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
                placeholder="Buscar unidade…"
                className="w-48 rounded-lg border border-input bg-background py-1.5 pl-8 pr-3 text-sm outline-none focus:border-primary"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                const isAll = range === "all";
                const rangeLabel = RANGE_LABEL[range];
                const rows = filteredUnits.map((u) => {
                  if (isAll) {
                    const at = showAtendimentos
                      ? atendimentosUnidade(u.unit ?? null, month, channel)
                      : undefined;
                    const base: Record<string, unknown> = {
                      Unidade: u.unit ?? "",
                      Avaliações: u.total > 0 ? u.total : "–",
                    };
                    if (showAtendimentos) base["Atendimentos"] = at == null ? "–" : at;
                    base["NPS Atendimento"] = u.att.total ? Number(u.att.nps.toFixed(2)) : "";
                    base["NPS Serviço"] = u.serv.total ? Number(u.serv.nps.toFixed(2)) : "";
                    base["NPS Geral"] = u.gen.total ? Number(u.gen.nps.toFixed(2)) : "";
                    base["Zona"] = u.gen.total ? u.gen.zone : "";
                    return base;
                  }
                  const totalV = rangeScores.reduce((s, n) => s + u.scoreCounts[n], 0);
                  const p = u.total > 0 ? (totalV / u.total) * 100 : 0;
                  const row: Record<string, unknown> = {
                    Unidade: u.unit ?? "",
                    Avaliações: u.total > 0 ? u.total : "–",
                  };
                  for (const n of rangeScores) row[`Nota ${n}`] = u.scoreCounts[n];
                  row[`Total ${rangeLabel}`] = totalV;
                  row["% na faixa"] = Number(p.toFixed(2));
                  return row;
                });
                if ((channel === "vapt" || channel === "balcao") && filteredUnits.length > 0) {
                  const visibleUnits = new Set(
                    filteredUnits.map((u) => u.unit).filter((x): x is string => !!x),
                  );
                  const consolidatedEvals = evals.filter(
                    (e) => e.unit != null && visibleUnits.has(e.unit),
                  );
                  const totalAval = consolidatedEvals.length;
                  if (isAll) {
                    const att = npsFromEvals(consolidatedEvals, "channelScore");
                    const srv = npsFromEvals(consolidatedEvals, "serviceScore");
                    const gen = npsGeneral(consolidatedEvals);
                    let atSum = 0,
                      atAny = false;
                    for (const u of filteredUnits) {
                      const v = atendimentosUnidade(u.unit ?? null, month, channel);
                      if (v != null) {
                        atSum += v;
                        atAny = true;
                      }
                    }
                    const totalRow: Record<string, unknown> = {
                      Unidade: "TOTAL / CONSOLIDADO",
                      Avaliações: totalAval,
                    };
                    if (showAtendimentos) totalRow["Atendimentos"] = atAny ? atSum : "–";
                    totalRow["NPS Atendimento"] = att.total ? Number(att.nps.toFixed(2)) : "";
                    totalRow["NPS Serviço"] = srv.total ? Number(srv.nps.toFixed(2)) : "";
                    totalRow["NPS Geral"] = gen.total ? Number(gen.nps.toFixed(2)) : "";
                    totalRow["Zona"] = gen.total ? gen.zone : "";
                    rows.push(totalRow);
                  } else {
                    const perScoreTotals = rangeScores.map((n) =>
                      filteredUnits.reduce((s, u) => s + u.scoreCounts[n], 0),
                    );
                    const totalV = perScoreTotals.reduce((a, b) => a + b, 0);
                    const p = totalAval > 0 ? (totalV / totalAval) * 100 : 0;
                    const row: Record<string, unknown> = {
                      Unidade: "TOTAL / CONSOLIDADO",
                      Avaliações: totalAval,
                    };
                    rangeScores.forEach((n, i) => {
                      row[`Nota ${n}`] = perScoreTotals[i];
                    });
                    row[`Total ${rangeLabel}`] = totalV;
                    row["% na faixa"] = Number(p.toFixed(2));
                    rows.push(row);
                  }
                }
                exportToXlsx({
                  baseName: `${title}-unidades-${rangeLabel}`,
                  sheets: [{ name: "Unidades", rows }],
                });
              }}

              className="no-print inline-flex items-center gap-1.5 rounded-lg border border-input bg-background px-3 py-1.5 text-sm hover:bg-secondary"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" /> Exportar Excel
            </button>
            <button
              type="button"
              onClick={handlePrint}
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
                    label="Unidade"
                    sortKey="unit"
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
                  {showAtendimentos && (
                    <SortHeader
                      label="Atendimentos"
                      sortKey="atend"
                      activeKey={sortKey}
                      dir={sortDir}
                      onSort={onSort}
                    />
                  )}
                  <SortHeader
                    label="NPS Atend."
                    sortKey="att"
                    activeKey={sortKey}
                    dir={sortDir}
                    onSort={onSort}
                  />
                  <SortHeader
                    label="NPS Serviço"
                    sortKey="serv"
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
                  <SortHeader
                    label="Zona"
                    sortKey="zone"
                    activeKey={sortKey}
                    dir={sortDir}
                    onSort={onSort}
                  />
                </tr>
              ) : (
                <tr>
                  <SortHeader
                    label="Unidade"
                    sortKey="unit"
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
                  {rangeScores.map((n) => (
                    <SortHeader
                      key={n}
                      label={`Nota ${n}`}
                      sortKey={`score${n}`}
                      activeKey={sortKey}
                      dir={sortDir}
                      onSort={onSort}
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
                          : range === "pro"
                            ? "text-success"
                            : ""
                    }
                  />
                  <SortHeader
                    label="% na faixa"
                    sortKey="rangeP"
                    activeKey={sortKey}
                    dir={sortDir}
                    onSort={onSort}
                  />
                </tr>
              )}
            </thead>
            <tbody>
              {filteredUnits.map((u) => {
                const totalV =
                  range === "all" ? 0 : rangeScores.reduce((s, n) => s + u.scoreCounts[n], 0);
                const p = range === "all" ? 0 : u.total > 0 ? (totalV / u.total) * 100 : 0;
                const cls =
                  range === "det"
                    ? "text-destructive"
                    : range === "neu"
                      ? "text-warning"
                      : range === "pro"
                        ? "text-success"
                        : "";
                const atend = showAtendimentos
                  ? atendimentosUnidade(u.unit ?? null, month, channel)
                  : null;
                return (
                  <tr
                    key={u.unit}
                    className="border-b border-border/60 last:border-0 hover:bg-secondary/40"
                  >
                    <td className="py-2.5 pr-3 font-medium">{u.unit}</td>
                    <td className="py-2.5 pr-3">
                      <span className="inline-flex items-center gap-2">
                        {u.total > 0 ? u.total.toLocaleString("pt-BR") : "–"}{" "}
                        {isLowSample(u.total) && <LowSampleBadge />}
                      </span>
                    </td>
                    {range === "all" ? (
                      <>
                        {showAtendimentos && (
                          <td className="py-2.5 pr-3">{fmtAtendimentos(atend)}</td>
                        )}
                        <td className="py-2.5 pr-3">{u.att.total ? formatNps(u.att.nps) : "—"}</td>
                        <td className="py-2.5 pr-3">
                          {u.serv.total ? formatNps(u.serv.nps) : "—"}
                        </td>
                        <td className="py-2.5 pr-3 font-semibold">
                          {u.gen.total ? formatNps(u.gen.nps) : "—"}
                        </td>
                        <td className="py-2.5 pr-3">
                          {u.gen.total ? <ZoneBadge zone={u.gen.zone} /> : "—"}
                        </td>
                      </>
                    ) : (
                      <>
                        {rangeScores.map((n) => (
                          <td key={n} className={`py-2.5 pr-3 ${cls}`}>
                            {u.scoreCounts[n].toLocaleString("pt-BR")}
                          </td>
                        ))}
                        <td className={`py-2.5 pr-3 font-semibold ${cls}`}>
                          {totalV.toLocaleString("pt-BR")}
                        </td>
                        <td className={`py-2.5 pr-3 ${cls}`}>{p.toFixed(2)}%</td>
                      </>
                    )}
                  </tr>
                );
              })}
              {!filteredUnits.length && (
                <tr>
                  <td
                    colSpan={
                      (range === "all" ? 6 : 3 + rangeScores.length) + (showAtendimentos ? 1 : 0)
                    }
                    className="py-8 text-center text-muted-foreground"
                  >
                    Nenhuma unidade encontrada
                  </td>
                </tr>
              )}
              {(channel === "vapt" || channel === "balcao") &&
                filteredUnits.length > 0 &&
                (() => {
                  const visibleUnits = new Set(
                    filteredUnits.map((u) => u.unit).filter((x): x is string => !!x),
                  );
                  const consolidatedEvals = evals.filter(
                    (e) => e.unit != null && visibleUnits.has(e.unit),
                  );
                  const totalAval = consolidatedEvals.length;
                  if (range === "all") {
                    const att = npsFromEvals(consolidatedEvals, "channelScore");
                    const srv = npsFromEvals(consolidatedEvals, "serviceScore");
                    const gen = npsGeneral(consolidatedEvals);
                    let atSum = 0,
                      atAny = false;
                    for (const u of filteredUnits) {
                      const v = atendimentosUnidade(u.unit ?? null, month, channel);
                      if (v != null) {
                        atSum += v;
                        atAny = true;
                      }
                    }
                    return (
                      <tr className="border-t-2 border-primary/40 bg-secondary/60 font-semibold">
                        <td className="py-2.5 pr-3">TOTAL / CONSOLIDADO</td>
                        <td className="py-2.5 pr-3">{totalAval.toLocaleString("pt-BR")}</td>
                        {showAtendimentos && (
                          <td className="py-2.5 pr-3">
                            {atAny ? atSum.toLocaleString("pt-BR") : "–"}
                          </td>
                        )}
                        <td className="py-2.5 pr-3">{att.total ? formatNps(att.nps) : "—"}</td>
                        <td className="py-2.5 pr-3">{srv.total ? formatNps(srv.nps) : "—"}</td>
                        <td className="py-2.5 pr-3">{gen.total ? formatNps(gen.nps) : "—"}</td>
                        <td className="py-2.5 pr-3">
                          {gen.total ? <ZoneBadge zone={gen.zone} /> : "—"}
                        </td>
                      </tr>
                    );
                  }
                  const perScoreTotals = rangeScores.map((n) =>
                    filteredUnits.reduce((s, u) => s + u.scoreCounts[n], 0),
                  );
                  const totalV = perScoreTotals.reduce((a, b) => a + b, 0);
                  const pct = totalAval > 0 ? (totalV / totalAval) * 100 : 0;
                  const cls =
                    range === "det"
                      ? "text-destructive"
                      : range === "neu"
                        ? "text-warning"
                        : "text-success";
                  return (
                    <tr className="border-t-2 border-primary/40 bg-secondary/60 font-semibold">
                      <td className="py-2.5 pr-3">TOTAL / CONSOLIDADO</td>
                      <td className="py-2.5 pr-3">{totalAval.toLocaleString("pt-BR")}</td>
                      {perScoreTotals.map((t, i) => (
                        <td key={rangeScores[i]} className={`py-2.5 pr-3 ${cls}`}>
                          {t.toLocaleString("pt-BR")}
                        </td>
                      ))}
                      <td className={`py-2.5 pr-3 ${cls}`}>{totalV.toLocaleString("pt-BR")}</td>
                      <td className={`py-2.5 pr-3 ${cls}`}>{pct.toFixed(2)}%</td>
                    </tr>
                  );
                })()}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}
