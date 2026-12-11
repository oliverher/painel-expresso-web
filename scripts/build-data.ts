/**
 * Pré-processa as planilhas mensais (public/data/*.xlsx) em JSON por mês
 * (public/data/json/YYYYMM.json + manifest.json), para o navegador não precisar
 * baixar ~110 MB de .xlsx e interpretá-los a cada visita.
 *
 * Uso:  npm run build:data
 *
 * Reutiliza o mesmo parser do app (loadDataset), então os números são idênticos.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadDataset } from "../src/lib/expresso/parser";
import { decodeEvaluations, encodeEvaluations } from "../src/lib/expresso/dataset-codec";
import type { Channel, Evaluation } from "../src/lib/expresso/types";
import { maskCpfs } from "../src/lib/expresso/mask-pii";

const ROOT = process.cwd();
const PUBLIC_DIR = join(ROOT, "public");
// Planilhas-fonte ficam fora de public/ (não são publicadas nem baixadas pelo navegador).
const SRC_DIR = join(ROOT, "data-src");
const OUT_DIR = join(PUBLIC_DIR, "data", "json");

// Fonte única da verdade: as mesmas planilhas que o app lia antes.
const SOURCES = [
  "painel-jan2025",
  "painel-fev2025",
  "painel-mar2025",
  "painel-abr2025",
  "painel-mai2025",
  "painel-jun2025",
  "painel-jul2025",
  "painel-ago2025",
  "painel-set2025",
  "painel-out2025",
  "painel-nov2025",
  "painel-dez2025",
  "painel-q1",
  "painel-abr",
  "painel-mai2026",
  "painel-jun2026",
  "painel-jul2026",
  "painel-ago2026",
  "painel-set2026",
  // Out/Nov 2026: se o .xlsx for colocado em public/data, entra automaticamente.
  "painel-out2026",
  "painel-nov2026",
].map((n) => `/data/${n}.xlsx`);

// O parser usa fetch(); aqui ele lê direto do disco.
const realFetch = globalThis.fetch;
globalThis.fetch = (async (input: RequestInfo | URL) => {
  const url = String(input);
  const file = join(SRC_DIR, url.replace("/data/", ""));
  if (!existsSync(file)) return new Response(null, { status: 404 });
  return new Response(readFileSync(file));
}) as typeof fetch;

const hash = (evals: Evaluation[]) =>
  createHash("sha256")
    .update(
      evals
        .map((e) => JSON.stringify(e, Object.keys(e).sort()))
        .sort()
        .join("\n"),
    )
    .digest("hex");

async function main() {
  const present = SOURCES.filter((s) => existsSync(join(SRC_DIR, s.replace("/data/", ""))));
  const missing = SOURCES.filter((s) => !present.includes(s));
  console.log(`Planilhas encontradas: ${present.length}/${SOURCES.length}`);
  for (const m of missing) console.warn(`  (ausente, ignorada) ${m}`);

  const ds = await loadDataset(present);

  // LGPD: nenhum CPF (em qualquer campo de texto) vai para os arquivos publicados.
  let cpfMasked = 0;
  for (const e of ds.evaluations as unknown as Record<string, unknown>[]) {
    for (const k of Object.keys(e)) {
      const v = e[k];
      if (typeof v === "string") {
        const m = maskCpfs(v);
        if (m !== v) {
          e[k] = m;
          cpfMasked++;
        }
      }
    }
  }
  console.log(`CPFs mascarados: ${cpfMasked} campo(s)`);

  const byMonth = new Map<number, Evaluation[]>();
  for (const e of ds.evaluations) {
    const k = e.month ?? 0;
    let arr = byMonth.get(k);
    if (!arr) byMonth.set(k, (arr = []));
    arr.push(e);
  }

  rmSync(OUT_DIR, { recursive: true, force: true });
  mkdirSync(OUT_DIR, { recursive: true });

  const months = [...byMonth.keys()].sort((a, b) => a - b);
  const manifestMonths: { month: number; file: string; count: number }[] = [];
  const rebuilt: Evaluation[] = [];
  for (const m of months) {
    const evals = byMonth.get(m)!;
    const file = m === 0 ? "sem-mes.json" : `${m}.json`;
    const encoded = encodeEvaluations(evals);
    writeFileSync(join(OUT_DIR, file), JSON.stringify(encoded));
    manifestMonths.push({ month: m, file, count: evals.length });
    // Garante que o formato compacto devolve exatamente as mesmas avaliações.
    for (const e of decodeEvaluations(JSON.parse(JSON.stringify(encoded)))) rebuilt.push(e);
  }

  // rawCounts == contagem por canal (o parser conta exatamente as avaliações geradas).
  const rawCounts = {
    vapt: 0,
    balcao: 0,
    web_logado: 0,
    web_nao_logado: 0,
    app: 0,
    whatsapp: 0,
  } as Record<Channel, number>;
  for (const e of ds.evaluations) rawCounts[e.channel]++;
  for (const k of Object.keys(rawCounts) as Channel[]) {
    if (rawCounts[k] !== ds.rawCounts[k]) {
      throw new Error(`rawCounts divergente em ${k}: ${rawCounts[k]} vs ${ds.rawCounts[k]}`);
    }
  }
  if (hash(rebuilt) !== hash(ds.evaluations))
    throw new Error("Conteúdo divergente após agrupar por mês.");

  writeFileSync(
    join(OUT_DIR, "manifest.json"),
    JSON.stringify({
      generatedAt: new Date().toISOString(),
      total: ds.evaluations.length,
      rawCounts,
      months: manifestMonths,
    }),
  );

  const bytes = readdirSync(OUT_DIR).reduce((s, f) => s + readFileSync(join(OUT_DIR, f)).length, 0);
  console.log(
    `OK: ${ds.evaluations.length} avaliações em ${months.length} arquivos (${(bytes / 1e6).toFixed(1)} MB JSON).`,
  );
  console.log("rawCounts:", rawCounts);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => {
    globalThis.fetch = realFetch;
  });
