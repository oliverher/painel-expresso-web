import { useQuery } from "@tanstack/react-query";
import { loadPrecomputedDataset } from "./dataset";
import type { Channel, Dataset, Evaluation } from "./types";
import { computeNps, zoneOf, isLowSample } from "./nps";
import { useMemo, useState, useCallback } from "react";
import { useMonth, monthInFilter, previousPeriod, type MonthFilter } from "./month-context";
import type { DeltaInfo } from "@/components/expresso/KpiCard";

export function useDataset() {
  return useQuery<Dataset>({
    queryKey: ["expresso-dataset"],
    queryFn: () => loadPrecomputedDataset(),
    staleTime: Infinity,
  });
}

export function useEvaluations(): Evaluation[] {
  const { data } = useDataset();
  const { month } = useMonth();
  return useMemo(() => {
    const all = data?.evaluations ?? [];
    return all.filter((e) => monthInFilter(e.month, month));
  }, [data, month]);
}

/** Avaliações do período imediatamente anterior ao filtro atual (ou null se não houver comparação). */
export function usePreviousPeriod(): {
  filter: MonthFilter;
  label: string;
  evals: Evaluation[];
} | null {
  const { data } = useDataset();
  const { month } = useMonth();
  return useMemo(() => {
    if (!data) return null;
    const months = new Set<number>();
    for (const e of data.evaluations) if (e.month) months.add(e.month);
    const prev = previousPeriod(month, [...months]);
    if (!prev) return null;
    const evals = data.evaluations.filter((e) => monthInFilter(e.month, prev.filter));
    return evals.length ? { ...prev, evals } : null;
  }, [data, month]);
}

/** Variação em pontos (NPS, p.p.) entre o período atual e o anterior. */
export function deltaPoints(
  cur: number,
  prev: number | null | undefined,
  unit: "pts" | "pp" = "pts",
  higherIsBetter = true,
): DeltaInfo | null {
  if (prev == null || !isFinite(cur) || !isFinite(prev)) return null;
  return { value: cur - prev, unit, higherIsBetter };
}

/** Variação relativa (%) entre o período atual e o anterior. */
export function deltaPercent(cur: number, prev: number | null | undefined): DeltaInfo | null {
  if (prev == null || prev <= 0 || !isFinite(cur)) return null;
  return { value: ((cur - prev) / prev) * 100, unit: "%" };
}

export function useChannelEvaluations(channel: Channel) {
  const evals = useEvaluations();
  return useMemo(() => evals.filter((e) => e.channel === channel), [evals, channel]);
}

// utility aggregations
// Para "imp" (pontos de melhoria) consideramos apenas avaliações de detratores
// (notas 0–6), separadamente para a parte do canal e do serviço.
export function rankCriteria(
  evals: Evaluation[],
  pick: "imp" | "high",
  scope: "channel" | "service" | "all" = "all",
) {
  const tally = new Map<string, number>();
  for (const e of evals) {
    if (scope !== "service") {
      const arr = pick === "imp" ? e.channelImprovements : e.channelHighlights;
      const include = pick === "high" || (e.channelScore != null && e.channelScore <= 6);
      if (include) for (const k of arr) tally.set(k, (tally.get(k) || 0) + 1);
    }
    if (scope !== "channel") {
      const arr = pick === "imp" ? e.serviceImprovements : e.serviceHighlights;
      const include = pick === "high" || (e.serviceScore != null && e.serviceScore <= 6);
      if (include) for (const k of arr) tally.set(k, (tally.get(k) || 0) + 1);
    }
  }
  const total = Array.from(tally.values()).reduce((a, b) => a + b, 0) || 1;
  return Array.from(tally.entries())
    .map(([label, count]) => ({ label, count, pct: (count / total) * 100 }))
    .sort((a, b) => b.count - a.count);
}

export function groupBy<T, K extends string | number>(
  list: T[],
  keyFn: (x: T) => K | undefined,
): Map<K, T[]> {
  const m = new Map<K, T[]>();
  for (const x of list) {
    const k = keyFn(x);
    if (k == null) continue;
    let arr = m.get(k);
    if (!arr) {
      arr = [];
      m.set(k, arr);
    }
    arr.push(x);
  }
  return m;
}

export function npsFromEvals(evals: Evaluation[], field: "channelScore" | "serviceScore") {
  return computeNps(evals.map((e) => e[field]));
}

export function npsGeneral(
  evals: Evaluation[],
  primaryField: "channelScore" | "serviceScore" = "channelScore",
) {
  // Média do NPS = média aritmética das NPS de canal e serviço (apenas as presentes).
  // A distribuição (detratores/neutros/promotores) vem do campo primário informado.
  const ch = computeNps(evals.map((e) => e.channelScore));
  const sv = computeNps(evals.map((e) => e.serviceScore));
  const present = [ch, sv].filter((x) => x.total > 0);
  const avg = present.length ? present.reduce((a, b) => a + b.nps, 0) / present.length : 0;
  const primary = primaryField === "channelScore" ? ch : sv;
  const avgTotal = present.length
    ? Math.round(present.reduce((a, b) => a + b.total, 0) / present.length)
    : 0;
  return {
    ...primary,
    nps: avg,
    zone: zoneOf(avg),
    total: avgTotal,
    lowSample: isLowSample(avgTotal),
  };
}

// simple global filters context-free hook
export function useGlobalFilters() {
  const [period, setPeriod] = useState<"all" | "30" | "90">("all");
  const [zone, setZone] = useState<
    "all" | "excelencia" | "qualidade" | "aperfeicoamento" | "critica"
  >("all");
  const apply = useCallback(
    (evals: Evaluation[]) => {
      let out = evals;
      if (period !== "all") {
        const days = Number(period);
        const cutoff = Date.now() - days * 86400000;
        out = out.filter((e) => {
          if (!e.date) return true;
          const t = Date.parse(e.date);
          return isFinite(t) ? t >= cutoff : true;
        });
      }
      return out;
    },
    [period],
  );
  return { period, setPeriod, zone, setZone, apply };
}
