/// <reference types="bun" />
import { beforeAll, afterAll, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { loadDataset } from "./parser";
import { volumeFor } from "./volumes";
import { atendimentosUnidade } from "./atendimentos-unidade";
import { ATENDIMENTOS_VAPT_UNIDADE } from "./atendimentos-vapt";
import { ATENDIMENTOS_BALCAO_UNIDADE } from "./atendimentos-balcao";
import { classifySentiment, isValidComment } from "./sentiment";
import type { Dataset } from "./types";
import workbook from "@/assets/painel-nov2026.xlsx.asset.json";

const originalFetch = globalThis.fetch;
let data: Dataset;
beforeAll(async () => {
  globalThis.fetch = Object.assign(
    async () =>
      new Response(
        readFileSync(
          process.env.NOVEMBER_WORKBOOK ??
            "/mnt/user-uploads/project/Painel_do_EXPRESSO-Novembro2026.xlsx",
        ),
      ),
    { preconnect: originalFetch.preconnect },
  );
  data = await loadDataset([workbook.url]);
}, 120000);
afterAll(() => {
  globalThis.fetch = originalFetch;
});

test("November evaluations follow unit, score, channel and service-name criteria", () => {
  expect(data.rawCounts).toEqual({
    vapt: 12941,
    balcao: 4,
    web_logado: 9065,
    web_nao_logado: 16,
    app: 136,
    whatsapp: 5842,
  });
  expect(data.evaluations).toHaveLength(28004);
});
test("All imported evaluations belong to November 2026", () => {
  expect([...new Set(data.evaluations.map((e) => e.month))]).toEqual([202611]);
});
test("November has no duplicated evaluation IDs within a channel", () => {
  expect(new Set(data.evaluations.map((e) => `${e.channel}:${e.id}`)).size).toBe(
    data.evaluations.length,
  );
});
test("Presencial imports ignore the unidentifiable service column T", () => {
  expect(
    data.evaluations
      .filter((e) => e.channel === "vapt" || e.channel === "balcao")
      .every((e) => e.service === "Não se aplica"),
  ).toBe(true);
});
test("Digital imports discard unnamed services", () => {
  expect(
    data.evaluations
      .filter((e) => ["web_logado", "app", "whatsapp"].includes(e.channel))
      .every((e) => e.service && e.service !== "Serviço sem nome"),
  ).toBe(true);
});
test("Official November volumes are separate from evaluations", () => {
  expect(
    ["vapt", "balcao", "web_nao_logado", "web_logado", "app", "whatsapp"].map((c) =>
      volumeFor(c as keyof Dataset["rawCounts"], 202611),
    ),
  ).toEqual([543676, 794, 3080545, 3699158, 29554, 98854]);
});
test("Unit attendance sums match both official presencial volumes", () => {
  expect(
    Object.keys(ATENDIMENTOS_VAPT_UNIDADE).reduce(
      (s, u) => s + (atendimentosUnidade(u, 202611, "vapt") ?? 0),
      0,
    ),
  ).toBe(543676);
  expect(
    Object.keys(ATENDIMENTOS_BALCAO_UNIDADE).reduce(
      (s, u) => s + (atendimentosUnidade(u, 202611, "balcao") ?? 0),
      0,
    ),
  ).toBe(794);
});
test("Short comments remain valid", () => {
  expect(["a", "1", ".", "👍"].map(isValidComment)).toEqual([true, true, true, true]);
});
test("Textual sentiment overrides the auxiliary score", () => {
  expect(classifySentiment("excelente", 0)).toBe("positivo");
  expect(classifySentiment("péssimo", 10)).toBe("negativo");
});
test("Inconclusive comments use the supplied score bands", () => {
  expect([0, 6, 7, 8, 9, 10].map((n) => classifySentiment(".", n))).toEqual([
    "negativo",
    "negativo",
    "neutro",
    "neutro",
    "positivo",
    "positivo",
  ]);
});
