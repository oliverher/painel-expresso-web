import master from "./servicos-master.json";

export interface ServicoMaster {
  id: string;
  nome: string;
  orgao: string;
  tipo: string;
}

export const ORGAO_NAO_IDENTIFICADO = "Órgão não identificado";

// Indexed lookup: ID (as trimmed string) → registro mestre.
const INDEX: Map<string, ServicoMaster> = (() => {
  const m = new Map<string, ServicoMaster>();
  for (const r of master as ServicoMaster[]) {
    const id = String(r.id ?? "").trim();
    if (!id) continue;
    m.set(id, {
      id,
      nome: String(r.nome ?? "").trim(),
      orgao: String(r.orgao ?? "").trim() || ORGAO_NAO_IDENTIFICADO,
      tipo: String(r.tipo ?? "").trim(),
    });
  }
  return m;
})();

export function normalizeServiceId(raw: unknown): string | undefined {
  if (raw == null) return undefined;
  const s = String(raw).trim();
  if (!s) return undefined;
  // Números do Excel podem vir como "952" ou 952 — mantemos como texto,
  // removendo casas decimais espúrias tipo "952.0".
  return s.replace(/\.0+$/, "");
}

export function getServicoMaster(id: string | undefined): ServicoMaster | undefined {
  if (!id) return undefined;
  return INDEX.get(id);
}

export function getOrgao(id: string | undefined): string {
  const rec = getServicoMaster(id);
  return rec?.orgao || ORGAO_NAO_IDENTIFICADO;
}

// Coleta em runtime IDs sem correspondência (para conferência administrativa).
const unmatched = new Set<string>();
export function reportUnmatchedId(id: string) {
  if (!id) return;
  if (!INDEX.has(id)) unmatched.add(id);
}
export function getUnmatchedIds(): string[] {
  return Array.from(unmatched).sort();
}
