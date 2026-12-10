// Formatação numérica única do painel (padrão brasileiro: 1.234,56).
const nf = (digits: number) =>
  new Intl.NumberFormat("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits });
const cache = new Map<number, Intl.NumberFormat>();
const get = (d: number) => {
  let f = cache.get(d);
  if (!f) cache.set(d, (f = nf(d)));
  return f;
};

export function fmtInt(n: number): string {
  return isFinite(n) ? get(0).format(n) : "—";
}
export function fmtDec(n: number, digits = 2): string {
  return isFinite(n) ? get(digits).format(n) : "—";
}
export function fmtPct(n: number, digits = 2): string {
  return isFinite(n) ? `${get(digits).format(n)}%` : "—";
}
/** Número com sinal explícito (+/−), ex.: +66,79. */
export function fmtSigned(n: number, digits = 2): string {
  if (!isFinite(n)) return "—";
  const s = get(digits).format(Math.abs(n));
  return `${n > 0 ? "+" : n < 0 ? "-" : ""}${s}`;
}
