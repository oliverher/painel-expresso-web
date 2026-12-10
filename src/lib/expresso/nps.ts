import type { NpsZone } from "./types";

export type NpsClass = "detrator" | "neutro" | "promotor";

// Regra de negócio centralizada: BAIXA AMOSTRA = número de avaliações <= 49.
export const LOW_SAMPLE_MAX = 49;

export function isLowSample(total: number | null | undefined): boolean {
  const n = Number(total);
  if (!isFinite(n) || n <= 0) return false;
  return n <= LOW_SAMPLE_MAX;
}

export function classify(score: number | undefined | null): NpsClass | null {
  if (score == null || isNaN(score)) return null;
  if (score <= 6) return "detrator";
  if (score <= 8) return "neutro";
  return "promotor";
}

export interface NpsResult {
  total: number;
  promoters: number;
  neutrals: number;
  detractors: number;
  promoterPct: number;
  neutralPct: number;
  detractorPct: number;
  nps: number; // -100 a 100
  zone: NpsZone;
  lowSample: boolean;
}

export function computeNps(scores: Array<number | null | undefined>): NpsResult {
  let p = 0,
    n = 0,
    d = 0,
    total = 0;
  for (const s of scores) {
    const c = classify(s);
    if (!c) continue;
    total++;
    if (c === "promotor") p++;
    else if (c === "neutro") n++;
    else d++;
  }
  const safe = total || 1;
  const promoterPct = (p / safe) * 100;
  const neutralPct = (n / safe) * 100;
  const detractorPct = (d / safe) * 100;
  const nps = total ? promoterPct - detractorPct : 0;
  return {
    total,
    promoters: p,
    neutrals: n,
    detractors: d,
    promoterPct,
    neutralPct,
    detractorPct,
    nps,
    zone: zoneOf(nps),
    lowSample: isLowSample(total),
  };
}

export function zoneOf(nps: number): NpsZone {
  if (nps >= 75) return "excelencia";
  if (nps >= 50) return "qualidade";
  if (nps >= 0) return "aperfeicoamento";
  return "critica";
}

export function formatNps(n: number): string {
  if (!isFinite(n)) return "—";
  // Padrão brasileiro (vírgula decimal); zero e positivos levam "+".
  const v = Math.abs(n).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${n >= 0 ? "+" : "-"}${v}`;
}

export function titleCase(s: string): string {
  return s
    .toLowerCase()
    .split(/\s+/)
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ")
    .trim();
}
