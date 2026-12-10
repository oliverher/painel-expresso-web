import type { Channel, Evaluation } from "./types";

/**
 * Formato compacto dos arquivos pré-processados (public/data/json/YYYYMM.json).
 * Textos repetidos (unidade, serviço, critérios, órgão...) vão para um dicionário
 * e cada avaliação vira uma linha (array) de valores/índices. Reduz ~5x o tamanho
 * e o custo de parse em relação a um array de objetos.
 */
export interface EncodedMonth {
  v: 1;
  /** dicionário de textos */
  s: string[];
  /** linhas: ver FIELDS */
  r: unknown[][];
}

// Ordem das colunas de cada linha:
// 0 id, 1 channel(idx), 2 date, 3 month, 4 unit(idx), 5 service(idx), 6 serviceId(idx),
// 7 orgao(idx), 8 channelScore, 9 channelImprovements(idx[]), 10 channelHighlights(idx[]),
// 11 serviceScore, 12 serviceImprovements(idx[]), 13 serviceHighlights(idx[]), 14 comment

export function encodeEvaluations(evals: Evaluation[]): EncodedMonth {
  const dict = new Map<string, number>();
  const s: string[] = [];
  const ix = (t: string | undefined): number | null => {
    if (t == null) return null;
    let i = dict.get(t);
    if (i === undefined) {
      i = s.length;
      dict.set(t, i);
      s.push(t);
    }
    return i;
  };
  const arr = (a: string[]) => a.map((t) => ix(t) as number);
  const r = evals.map((e) => [
    e.id,
    ix(e.channel),
    e.date ?? null,
    e.month ?? null,
    ix(e.unit),
    ix(e.service),
    ix(e.serviceId),
    ix(e.orgao),
    e.channelScore ?? null,
    arr(e.channelImprovements),
    arr(e.channelHighlights),
    e.serviceScore ?? null,
    arr(e.serviceImprovements),
    arr(e.serviceHighlights),
    e.comment ?? null,
  ]);
  return { v: 1, s, r };
}

export function decodeEvaluations(enc: EncodedMonth): Evaluation[] {
  const s = enc.s;
  const str = (i: unknown) => (i == null ? undefined : s[i as number]);
  const list = (a: unknown) => (a as number[]).map((i) => s[i]);
  const out: Evaluation[] = new Array(enc.r.length);
  for (let n = 0; n < enc.r.length; n++) {
    const x = enc.r[n];
    const e: Evaluation = {
      id: x[0] as string | number,
      channel: s[x[1] as number] as Channel,
      channelImprovements: list(x[9]),
      channelHighlights: list(x[10]),
      serviceImprovements: list(x[12]),
      serviceHighlights: list(x[13]),
    };
    if (x[2] != null) e.date = x[2] as string;
    if (x[3] != null) e.month = x[3] as number;
    if (x[4] != null) e.unit = str(x[4]);
    if (x[5] != null) e.service = str(x[5]);
    if (x[6] != null) e.serviceId = str(x[6]);
    if (x[7] != null) e.orgao = str(x[7]);
    if (x[8] != null) e.channelScore = x[8] as number;
    if (x[11] != null) e.serviceScore = x[11] as number;
    if (x[14] != null) e.comment = x[14] as string;
    out[n] = e;
  }
  return out;
}
