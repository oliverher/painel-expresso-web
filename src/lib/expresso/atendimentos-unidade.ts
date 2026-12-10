import { ATENDIMENTOS_VAPT_UNIDADE } from "./atendimentos-vapt";
import { ATENDIMENTOS_BALCAO_UNIDADE } from "./atendimentos-balcao";
import type { MonthFilter } from "./month-context";
import type { Channel } from "./types";

const ALL_MONTHS: number[] = [
  202501, 202502, 202503, 202504, 202505, 202506, 202507, 202508, 202509, 202510, 202511, 202512,
  202601, 202602, 202603, 202604, 202605, 202606, 202607, 202608, 202609, 202610, 202611,
];

function monthsFor(f: MonthFilter): number[] {
  if (f === "all") return ALL_MONTHS.slice();
  if (typeof f === "number") return [f];
  if (f.kind === "range") {
    const lo = Math.min(f.from, f.to),
      hi = Math.max(f.from, f.to);
    return ALL_MONTHS.filter((m) => m >= lo && m <= hi);
  }
  return ALL_MONTHS.filter((m) => f.months.includes(m));
}

function mapFor(
  channel: Channel | undefined,
): Record<string, Record<number, number | null>> | null {
  if (channel === "balcao") return ATENDIMENTOS_BALCAO_UNIDADE;
  if (channel === "vapt" || channel == null) return ATENDIMENTOS_VAPT_UNIDADE;
  return null;
}

/**
 * Retorna o quantitativo de atendimentos por unidade (Vapt Vupt ou Balcão) no
 * período selecionado. Regras:
 *  - null ("–") = período não aplicável e é ignorado no somatório.
 *  - 0 = unidade existente sem atendimento no mês (soma normalmente).
 *  - Se todos os meses do período forem "–" (ou a unidade não constar),
 *    retorna null → deve ser apresentado como "–".
 */
export function atendimentosUnidade(
  unit: string | null | undefined,
  month: MonthFilter,
  channel: Channel = "vapt",
): number | null {
  if (!unit) return null;
  const map = mapFor(channel);
  if (!map) return null;
  const um = map[unit];
  if (!um) return null;
  const months = monthsFor(month);
  let sum = 0;
  let anyValid = false;
  for (const m of months) {
    const v = um[m];
    if (v == null) continue;
    anyValid = true;
    sum += v;
  }
  return anyValid ? sum : null;
}

// Wrapper mantido por compatibilidade — usado nos pontos que só tratam do Vapt Vupt.
export function atendimentosVaptUnidade(
  unit: string | null | undefined,
  month: MonthFilter,
): number | null {
  return atendimentosUnidade(unit, month, "vapt");
}

export function fmtAtendimentos(v: number | null): string {
  return v == null ? "–" : v.toLocaleString("pt-BR");
}

/**
 * Retorna as unidades do canal indicado que possuem pelo menos um registro de
 * atendimento no período selecionado (valor numérico ≥ 0, ignorando "–"/null).
 */
export function unidadesComAtendimento(month: MonthFilter, channel: Channel = "vapt"): string[] {
  const map = mapFor(channel);
  if (!map) return [];
  const out: string[] = [];
  for (const unit of Object.keys(map)) {
    if (atendimentosUnidade(unit, month, channel) != null) out.push(unit);
  }
  return out;
}
