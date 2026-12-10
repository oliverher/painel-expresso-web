import { createContext, useContext, useState, type ReactNode } from "react";

// Codificação YYYYMM (ex.: 202510 = out/2025, 202601 = jan/2026)
export type MonthRange = { kind: "range"; from: number; to: number };
export type MonthMulti = { kind: "multi"; months: number[] };
export type MonthFilter = "all" | number | MonthRange | MonthMulti;

export const MONTH_OPTIONS: { value: "all" | number; label: string }[] = [
  { value: "all", label: "Todos os meses" },
  { value: 202501, label: "Janeiro/2025" },
  { value: 202502, label: "Fevereiro/2025" },
  { value: 202503, label: "Março/2025" },
  { value: 202504, label: "Abril/2025" },
  { value: 202505, label: "Maio/2025" },
  { value: 202506, label: "Junho/2025" },
  { value: 202507, label: "Julho/2025" },
  { value: 202508, label: "Agosto/2025" },
  { value: 202509, label: "Setembro/2025" },
  { value: 202510, label: "Outubro/2025" },
  { value: 202511, label: "Novembro/2025" },
  { value: 202512, label: "Dezembro/2025" },
  { value: 202601, label: "Janeiro/2026" },
  { value: 202602, label: "Fevereiro/2026" },
  { value: 202603, label: "Março/2026" },
  { value: 202604, label: "Abril/2026" },
  { value: 202605, label: "Maio/2026" },
  { value: 202606, label: "Junho/2026" },
  { value: 202607, label: "Julho/2026" },
  { value: 202608, label: "Agosto/2026" },
  { value: 202609, label: "Setembro/2026" },
  { value: 202610, label: "Outubro/2026" },
  { value: 202611, label: "Novembro/2026" },
];

const MONTH_PT = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

export function monthLabel(m: number): string {
  const idx = (m % 100) - 1;
  if (idx < 0 || idx > 11) return String(m);
  return `${MONTH_PT[idx]}/${Math.floor(m / 100)}`;
}

export function monthInFilter(m: number | undefined, f: MonthFilter): boolean {
  if (m == null) return false;
  if (f === "all") return true;
  if (typeof f === "number") return m === f;
  if (f.kind === "range") {
    const lo = Math.min(f.from, f.to),
      hi = Math.max(f.from, f.to);
    return m >= lo && m <= hi;
  }
  return f.months.includes(m);
}

export function enumerateMonths(f: MonthFilter, available: number[]): number[] {
  if (f === "all") return available.slice();
  if (typeof f === "number") return available.includes(f) ? [f] : [];
  if (f.kind === "range") {
    const lo = Math.min(f.from, f.to),
      hi = Math.max(f.from, f.to);
    return available.filter((m) => m >= lo && m <= hi);
  }
  return available.filter((m) => f.months.includes(m));
}

export function periodLabel(f: MonthFilter): string {
  if (f === "all") return "Todos os meses";
  if (typeof f === "number") return monthLabel(f);
  if (f.kind === "range") return `${monthLabel(f.from)} a ${monthLabel(f.to)}`;
  if (!f.months.length) return "Nenhum mês selecionado";
  if (f.months.length <= 3)
    return f.months
      .slice()
      .sort((a, b) => a - b)
      .map(monthLabel)
      .join(", ");
  return `${f.months.length} meses selecionados`;
}

const Ctx = createContext<{ month: MonthFilter; setMonth: (m: MonthFilter) => void }>({
  month: "all",
  setMonth: () => {},
});

export function MonthProvider({ children }: { children: ReactNode }) {
  const [month, setMonth] = useState<MonthFilter>("all");
  return <Ctx.Provider value={{ month, setMonth }}>{children}</Ctx.Provider>;
}

export function useMonth() {
  return useContext(Ctx);
}

/**
 * Período imediatamente anterior ao filtro atual, para comparar indicadores.
 * - mês único  -> o mês anterior que tenha dados;
 * - intervalo  -> os N meses (com dados) imediatamente antes do início, N = tamanho do intervalo;
 * - "todos"/seleção livre -> sem comparação (null).
 * `available` = meses com dados.
 */
export function previousPeriod(
  f: MonthFilter,
  available: number[],
): { filter: MonthFilter; label: string } | null {
  const asc = [...available].sort((a, b) => a - b);
  if (typeof f === "number") {
    const prev = [...asc].reverse().find((m) => m < f);
    return prev != null ? { filter: prev, label: "vs. mês anterior" } : null;
  }
  if (f !== "all" && f.kind === "range") {
    const lo = Math.min(f.from, f.to);
    const hi = Math.max(f.from, f.to);
    const inRange = asc.filter((m) => m >= lo && m <= hi);
    if (!inRange.length) return null;
    const before = asc.filter((m) => m < lo);
    const months = before.slice(Math.max(0, before.length - inRange.length));
    return months.length === inRange.length
      ? { filter: { kind: "multi", months }, label: "vs. período anterior" }
      : null;
  }
  return null;
}
