// Classificação de sentimento dos comentários dos cidadãos.
// O texto prevalece; a nota é usada somente quando o texto é inconclusivo.

import type { Evaluation } from "./types";

export type Sentiment = "positivo" | "negativo" | "neutro";

const POS_TERMS = [
  "otim",
  "ótim",
  "excelente",
  "maravilh",
  "perfeit",
  "amei",
  "gostei",
  "parabens",
  "parabéns",
  "obrigad",
  "top ",
  "rapid",
  "rápid",
  "eficient",
  "educad",
  "atencios",
  "cordial",
  "prestativ",
  "gentil",
  "simpat",
  "resolveu",
  "ajudou",
  "ajudaram",
  "satisfeit",
  "facil",
  "fácil",
  "melhor",
  "positiv",
  "feliz",
  "contente",
  "agil",
  "ágil",
  "incrivel",
  "incrível",
  "funcionou",
  "tranqu",
  "show",
  "elogi",
  "nota 10",
  "nota dez",
  "ador",
  "recomend",
  "competent",
  "atendimento bom",
  "atendimento otimo",
  "atendimento excelente",
  "rapido",
  "rápido",
  "bem atendid",
  "bom atendimento",
  "muito bom",
  "foi bom",
  "profissional",
  "eficaz",
  "qualidade",
  "aprovad",
  "satisfatorio",
  "satisfatório",
  "sucesso",
  "resolvido",
  "resolvida",
];

const NEG_TERMS = [
  "ruim",
  "pessim",
  "péssim",
  "horriv",
  "horrív",
  "demor",
  "lento",
  "lenta",
  "lentidao",
  "lentidão",
  "dificil",
  "difícil",
  "problema",
  " erro",
  "nao funcion",
  "não funcion",
  "reclam",
  "insatisf",
  " mal ",
  "grossei",
  "desorgani",
  "absurd",
  "piora",
  "piorou",
  "pior",
  "odiei",
  "detest",
  "decepcion",
  "incompetent",
  "despreparad",
  "desrespeit",
  "ignorou",
  "negou",
  "atraso",
  "atrasad",
  "fila ",
  "esperar",
  "esperei",
  "demorou",
  "cancel",
  "quebr",
  "trav ",
  " bug",
  "falha",
  "nao consegui",
  "não consegui",
  "pessima",
  "péssima",
  "ngm",
  "ninguem",
  "ninguém",
  "perdi",
  "perda de tempo",
  "burocra",
  "complica",
  "confus",
  "errad",
  "nao gostei",
  "não gostei",
  "mal atendimento",
  "mau atendimento",
  "ineficien",
  "nao resolveu",
  "não resolveu",
  "descaso",
  "indign",
  "inaceitavel",
  "inaceitável",
  "terrivel",
  "terrível",
];

const NEGATORS = ["nao ", "não ", "nunca ", "jamais ", "sem "];

function normalize(s: string): string {
  return ` ${s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()} `;
}

function countHits(text: string, terms: string[]): number {
  let n = 0;
  for (const t of terms) {
    const term = t
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
    let idx = 0;
    while ((idx = text.indexOf(term, idx)) !== -1) {
      // Crude negation: if a negator appears in the 18 chars before the term,
      // flip the contribution by skipping it (counts as one for the opposite).
      const window = text.slice(Math.max(0, idx - 18), idx);
      const negated = NEGATORS.some((neg) => window.includes(neg));
      if (!negated) n++;
      idx += term.length;
    }
  }
  return n;
}

export function isValidComment(comment: string | null | undefined): boolean {
  return comment != null && String(comment).trim().length > 0;
}

/** Nota auxiliar definida pela coluna própria de cada canal. */
export function sentimentScore(evaluation: Evaluation): number | undefined {
  return evaluation.channel === "web_nao_logado"
    ? evaluation.channelScore
    : evaluation.serviceScore;
}

function classifyByScore(score: number | null | undefined): Sentiment {
  if (score != null && Number.isFinite(score)) {
    if (score >= 9) return "positivo";
    if (score >= 7) return "neutro";
    return "negativo";
  }
  return "neutro";
}

export function classifySentiment(
  comment: string | null | undefined,
  auxiliaryScore?: number | null,
): Sentiment | null {
  if (!isValidComment(comment)) return null;
  const text = normalize(String(comment));
  const pos = countHits(text, POS_TERMS);
  const neg = countHits(text, NEG_TERMS);
  if (pos > neg) return "positivo";
  if (neg > pos) return "negativo";
  return classifyByScore(auxiliaryScore);
}

export const SENTIMENT_LABEL: Record<Sentiment, string> = {
  positivo: "positivo",
  negativo: "negativo",
  neutro: "neutro",
};
