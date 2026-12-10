import * as XLSX from "xlsx";
import type { Channel, Dataset, Evaluation } from "./types";
import { titleCase } from "./nps";
import { canonicalUnit } from "./units";
import { getOrgao, normalizeServiceId, reportUnmatchedId } from "./servicos";
import octoberWorkbook from "@/assets/painel-out2026.xlsx.asset.json";
import novemberWorkbook from "@/assets/painel-nov2026.xlsx.asset.json";

const SENSITIVE_PATTERNS = [
  /cpf/i,
  /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/,
  /\b\d{11}\b/,
  /[\w.+-]+@[\w-]+\.[\w.-]+/,
  /\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/,
];

function anonymize(s: unknown): string | undefined {
  if (s == null) return undefined;
  let str = String(s).trim();
  if (!str) return undefined;
  for (const re of SENSITIVE_PATTERNS) str = str.replace(re, "•••");
  return str;
}

function isX(v: unknown): boolean {
  if (v == null) return false;
  return String(v).trim().toLowerCase() === "x";
}

function num(v: unknown): number | undefined {
  if (v == null || v === "") return undefined;
  const n = Number(v);
  return isFinite(n) ? n : undefined;
}

function extractMonth(...vals: unknown[]): number | undefined {
  for (const v of vals) {
    let d: Date | undefined;
    if (v instanceof Date && !isNaN(v.getTime())) d = v;
    else if (typeof v === "string" && v) {
      const t = Date.parse(v);
      if (isFinite(t)) d = new Date(t);
    }
    if (d) return d.getFullYear() * 100 + (d.getMonth() + 1);
  }
  return undefined;
}

function unitName(code: unknown): string | undefined {
  if (!code) return undefined;
  let raw = String(code).trim();
  if (!raw) return undefined;
  // remove sujeira de caminho de arquivo colada ao nome ("...goias/tmp/assets/x/favicon.ico")
  raw = raw
    .replace(/\/[^\s/]*\.[a-z0-9]{2,5}$/i, "")
    .replace(/\/(tmp|var|assets|home|usr)\/.*$/i, "");
  // descarta números e separadores no início e no fim ("61-posse", "posse 2", "17_novaamerica")
  raw = raw.replace(/^[\s\d.\-_/]+/, "").replace(/[\s\d.\-_/]+$/, "");
  // remove números soltos no meio entre separadores ("nova-2-america")
  raw = raw.replace(/[-_/]\s*\d+\s*(?=[-_/])/g, "");
  if (!raw) return undefined;
  // separar camelCase e normalizar separadores
  const spaced = raw
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[-_/]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return titleCase(spaced);
}

function critLabel(header: string): string {
  // "O que podemos melhorar?  [A forma que fui atendido na recepção.]"
  const m = header.match(/\[(.+?)\]/);
  if (m) return m[1].trim().replace(/\.$/, "");
  return header.trim();
}

function rowsToObjects(ws: XLSX.WorkSheet): { headers: string[]; rows: any[][] } {
  const data = XLSX.utils.sheet_to_json<any[]>(ws, { header: 1, defval: null, raw: true });
  const headers = (data[0] || []).map((h: any) => (h == null ? "" : String(h)));
  return { headers, rows: data.slice(1) };
}

const TEST_RE = /\bteste?s?\b/i;
function isTest(v: unknown): boolean {
  if (v == null) return false;
  return TEST_RE.test(String(v));
}

// Extrai o valor de "nomeServico" da coluna AP (que vem como JSON string).
// Se não houver nome, retorna "Serviço sem nome".
function extractServiceName(v: unknown): string {
  const FALLBACK = "Serviço sem nome";
  if (v == null) return FALLBACK;
  const raw = String(v).trim();
  if (!raw) return FALLBACK;
  const m = raw.match(/"nomeServico"\s*:\s*"([^"]*)"/i);
  if (m && m[1].trim()) return m[1].trim();
  // se já é um nome simples (sem JSON), usa direto
  if (!raw.includes('"') && !raw.includes("{")) return raw;
  return FALLBACK;
}

function parsePresencial(ws: XLSX.WorkSheet, channel: Channel, currentRules = false): Evaluation[] {
  const { headers, rows } = rowsToObjects(ws);
  // 0-indexed: I=8, J=9, K-S=10..18, T=19, U=20, V-AG=21..32, AH=33
  const out: Evaluation[] = [];
  rows.forEach((r, i) => {
    const parsed = unitName(r[8]);
    const unit = canonicalUnit(channel, parsed);
    if (!unit) return; // só linhas com unidade preenchida na coluna I
    if (!currentRules && isTest(r[33])) return; // preserva processamento histórico
    const channelScore = num(r[9]);
    const serviceScore = num(r[20]);
    if (channelScore == null && serviceScore == null) return;
    const chanImpr: string[] = [];
    const chanHigh: string[] = [];
    for (let c = 10; c <= 15; c++) if (isX(r[c])) chanImpr.push(critLabel(headers[c] || ""));
    for (let c = 16; c <= 18; c++) if (isX(r[c])) chanHigh.push(critLabel(headers[c] || ""));
    const servImpr: string[] = [];
    const servHigh: string[] = [];
    for (let c = 21; c <= 28; c++) if (isX(r[c])) servImpr.push(critLabel(headers[c] || ""));
    for (let c = 29; c <= 32; c++) if (isX(r[c])) servHigh.push(critLabel(headers[c] || ""));
    out.push({
      id: r[0] ?? `${channel}-${i}`,
      channel,
      date: r[1] ? String(r[1]) : r[5] ? String(r[5]) : undefined,
      month: extractMonth(r[1], r[5]),
      unit,
      service: currentRules ? "Não se aplica" : r[19] ? String(r[19]).trim() : "Não se aplica",
      channelScore,
      channelImprovements: chanImpr,
      channelHighlights: chanHigh,
      serviceScore,
      serviceImprovements: servImpr,
      serviceHighlights: servHigh,
      comment: anonymize(r[33]),
    });
  });
  return out;
}

function parseCanaisDigitais(ws: XLSX.WorkSheet, currentRules = false): Evaluation[] {
  const { headers, rows } = rowsToObjects(ws);
  // J=9 nota canal, K-V=10..21 critérios canal (4 melhoria, 4 não-10, 4 destaque)
  // W=22 nota serviço, X-AH=23..33 critérios serviço (3+3+3 = 9, +totem 32-33? )
  // AI=34 comentário, AJ=35 canal, AP=41 nomeServico
  const out: Evaluation[] = [];
  rows.forEach((r, i) => {
    const canalRaw = String(r[35] ?? "")
      .trim()
      .toUpperCase();
    if (
      canalRaw !== "WEB" &&
      canalRaw !== "APP" &&
      !canalRaw.includes("WHATS") &&
      canalRaw !== "ZAP"
    )
      return; // só linhas WEB, APP ou WHATSAPP na coluna AJ
    const serviceScore = num(r[22]);
    if (serviceScore == null) return; // só linhas com nota atribuída na coluna W
    // Coluna AI (comentário): descarta linhas de teste (WEB logado e APP)
    if (!currentRules && isTest(r[34])) return;
    const service = extractServiceName(r[41]);
    if (currentRules && service === "Serviço sem nome") return;
    const channelScore = num(r[9]);
    const chanImpr: string[] = [];
    const chanHigh: string[] = [];
    for (let c = 10; c <= 17; c++) if (isX(r[c])) chanImpr.push(critLabel(headers[c] || ""));
    for (let c = 18; c <= 21; c++) if (isX(r[c])) chanHigh.push(critLabel(headers[c] || ""));
    const servImpr: string[] = [];
    const servHigh: string[] = [];
    // Coluna W (serviço): só considera critérios quando há nota atribuída em W,
    // independentemente da coluna J (nota do canal).
    if (serviceScore != null) {
      for (let c = 23; c <= 28; c++) if (isX(r[c])) servImpr.push(critLabel(headers[c] || ""));
      for (let c = 29; c <= 31; c++) if (isX(r[c])) servHigh.push(critLabel(headers[c] || ""));
      if (currentRules && isX(r[32])) servHigh.push(critLabel(headers[32] || ""));
      if (currentRules && isX(r[33])) servImpr.push(critLabel(headers[33] || ""));
    }
    const canalNorm = String(canalRaw ?? "").toUpperCase();
    const channel: Channel =
      canalNorm === "APP"
        ? "app"
        : canalNorm.includes("WHATS") || canalNorm === "ZAP"
          ? "whatsapp"
          : "web_logado";
    const serviceId = normalizeServiceId(r[40]);
    if (serviceId) reportUnmatchedId(serviceId);
    const orgao = getOrgao(serviceId);
    out.push({
      id: r[0] ?? `dig-${i}`,
      channel,
      date: r[1] ? String(r[1]) : r[5] ? String(r[5]) : undefined,
      month: extractMonth(r[1], r[5]),
      service,
      serviceId,
      orgao,
      channelScore,
      channelImprovements: chanImpr,
      channelHighlights: chanHigh,
      serviceScore,
      serviceImprovements: servImpr,
      serviceHighlights: servHigh,
      comment: anonymize(r[34]),
    });
  });
  return out;
}

function parsePortalNaoLogado(ws: XLSX.WorkSheet, currentRules = false): Evaluation[] {
  const { headers, rows } = rowsToObjects(ws);
  // J=9 nota, K-V=10..21 critérios (4+4+4), W=22 comentário
  const out: Evaluation[] = [];
  rows.forEach((r, i) => {
    const score = num(r[9]);
    if (score == null) return;
    if (!currentRules && isTest(r[22])) return; // preserva processamento histórico
    const impr: string[] = [];
    const high: string[] = [];
    for (let c = 10; c <= 17; c++) if (isX(r[c])) impr.push(critLabel(headers[c] || ""));
    for (let c = 18; c <= 21; c++) if (isX(r[c])) high.push(critLabel(headers[c] || ""));
    out.push({
      id: r[0] ?? `portal-${i}`,
      channel: "web_nao_logado",
      date: r[1] ? String(r[1]) : r[5] ? String(r[5]) : undefined,
      month: extractMonth(r[1], r[5]),
      channelScore: score,
      channelImprovements: impr,
      channelHighlights: high,
      serviceImprovements: [],
      serviceHighlights: [],
      comment: anonymize(r[22]),
    });
  });
  return out;
}

const DEFAULT_SOURCES = [
  "/data/painel-jan2025.xlsx",
  "/data/painel-fev2025.xlsx",
  "/data/painel-mar2025.xlsx",
  "/data/painel-abr2025.xlsx",
  "/data/painel-mai2025.xlsx",
  "/data/painel-jun2025.xlsx",
  "/data/painel-jul2025.xlsx",
  "/data/painel-ago2025.xlsx",
  "/data/painel-set2025.xlsx",
  "/data/painel-out2025.xlsx",
  "/data/painel-nov2025.xlsx",
  "/data/painel-dez2025.xlsx",
  "/data/painel-q1.xlsx",
  "/data/painel-abr.xlsx",
  "/data/painel-mai2026.xlsx",
  "/data/painel-jun2026.xlsx",
  "/data/painel-jul2026.xlsx",
  "/data/painel-ago2026.xlsx",
  "/data/painel-set2026.xlsx",
  octoberWorkbook.url,
  novemberWorkbook.url,
];

async function loadOne(
  url: string,
): Promise<{ evaluations: Evaluation[]; rawCounts: Record<Channel, number> }> {
  const empty = {
    evaluations: [] as Evaluation[],
    rawCounts: {
      vapt: 0,
      balcao: 0,
      web_logado: 0,
      web_nao_logado: 0,
      app: 0,
      whatsapp: 0,
    } as Record<Channel, number>,
  };
  try {
    const res = await fetch(url);
    if (!res.ok) return empty;
    const buf = await res.arrayBuffer();
    const wb = XLSX.read(buf, { type: "array", cellDates: true });
    const sheetNames = wb.SheetNames;
    const currentRules =
      url === octoberWorkbook.url ||
      url === novemberWorkbook.url ||
      /painel-(out|nov|dez)2026\.xlsx$/.test(url);
    const find = (re: RegExp) => sheetNames.find((n) => re.test(n));
    const evaluations: Evaluation[] = [];
    const rawCounts: Record<Channel, number> = {
      vapt: 0,
      balcao: 0,
      web_logado: 0,
      web_nao_logado: 0,
      app: 0,
      whatsapp: 0,
    };

    const vapt = find(/vapt/i);
    if (vapt) {
      const e = parsePresencial(wb.Sheets[vapt], "vapt", currentRules);
      evaluations.push(...e);
      rawCounts.vapt += e.length;
    }
    const balcao = find(/balc/i);
    if (balcao) {
      const e = parsePresencial(wb.Sheets[balcao], "balcao", currentRules);
      evaluations.push(...e);
      rawCounts.balcao += e.length;
    }
    const dig = find(/digit/i);
    if (dig) {
      const e = parseCanaisDigitais(wb.Sheets[dig], currentRules);
      evaluations.push(...e);
      rawCounts.app += e.filter((x) => x.channel === "app").length;
      rawCounts.web_logado += e.filter((x) => x.channel === "web_logado").length;
      rawCounts.whatsapp += e.filter((x) => x.channel === "whatsapp").length;
    }
    const portal = find(/portal/i);
    if (portal) {
      const e = parsePortalNaoLogado(wb.Sheets[portal], currentRules);
      evaluations.push(...e);
      rawCounts.web_nao_logado += e.length;
    }
    return { evaluations, rawCounts };
  } catch {
    return empty;
  }
}

export async function loadDataset(urls: string[] = DEFAULT_SOURCES): Promise<Dataset> {
  // Carrega todos os arquivos em paralelo (antes era sequencial = principal gargalo).
  const parts = await Promise.all(urls.map(loadOne));
  const evaluations: Evaluation[] = [];
  const rawCounts: Record<Channel, number> = {
    vapt: 0,
    balcao: 0,
    web_logado: 0,
    web_nao_logado: 0,
    app: 0,
    whatsapp: 0,
  };
  for (const p of parts) {
    evaluations.push(...p.evaluations);
    rawCounts.vapt += p.rawCounts.vapt;
    rawCounts.balcao += p.rawCounts.balcao;
    rawCounts.web_logado += p.rawCounts.web_logado;
    rawCounts.web_nao_logado += p.rawCounts.web_nao_logado;
    rawCounts.app += p.rawCounts.app;
    rawCounts.whatsapp += p.rawCounts.whatsapp;
  }
  return { evaluations, loadedAt: Date.now(), rawCounts };
}
