import type { Channel, Dataset, Evaluation } from "./types";
import { decodeEvaluations, type EncodedMonth } from "./dataset-codec";

/**
 * Carrega os dados pré-processados (public/data/json), gerados por `npm run build:data`.
 * Substitui o download e o parse de ~110 MB de planilhas .xlsx no navegador.
 * O parser de .xlsx (parser.ts) continua existindo, só que usado apenas pelo script de build e pelos testes.
 */
interface Manifest {
  generatedAt: string;
  total: number;
  rawCounts: Record<Channel, number>;
  months: { month: number; file: string; count: number }[];
}

const BASE = "/data/json";

async function getJson<T>(file: string): Promise<T> {
  const res = await fetch(`${BASE}/${file}`);
  if (!res.ok) throw new Error(`Falha ao carregar ${file} (${res.status})`);
  return (await res.json()) as T;
}

export async function loadPrecomputedDataset(): Promise<Dataset> {
  const manifest = await getJson<Manifest>("manifest.json");
  const parts = await Promise.all(
    manifest.months.map(async (m) => decodeEvaluations(await getJson<EncodedMonth>(m.file))),
  );
  const evaluations: Evaluation[] = [];
  for (const p of parts) for (const e of p) evaluations.push(e);
  return { evaluations, loadedAt: Date.now(), rawCounts: manifest.rawCounts };
}
