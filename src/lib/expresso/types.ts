export type Channel = "vapt" | "balcao" | "web_logado" | "web_nao_logado" | "app" | "whatsapp";

// Canais digitais (mesma arquitetura de página/filtros)
export const DIGITAL_CHANNELS = ["web_logado", "app", "whatsapp"] as const;
export type DigitalChannel = (typeof DIGITAL_CHANNELS)[number];
export function isDigitalChannel(c: Channel): c is DigitalChannel {
  return (DIGITAL_CHANNELS as readonly string[]).includes(c);
}
export const ALL_CHANNELS: Channel[] = [
  "vapt",
  "balcao",
  "web_nao_logado",
  "web_logado",
  "app",
  "whatsapp",
];

export const CHANNEL_LABEL: Record<Channel, string> = {
  vapt: "EXPRESSO Loja - Vapt Vupt",
  balcao: "EXPRESSO Balcão",
  web_nao_logado: "Portal Web (não logado)",
  web_logado: "Portal Web (logado)",
  app: "EXPRESSO App",
  whatsapp: "EXPRESSO WhatsApp",
};

export const CHANNEL_SHORT: Record<Channel, string> = {
  vapt: "Vapt Vupt",
  balcao: "Balcão",
  web_nao_logado: "Web não logado",
  web_logado: "Web logado",
  app: "App",
  whatsapp: "WhatsApp",
};

export interface Evaluation {
  id: string | number;
  channel: Channel;
  date?: string;
  month?: number; // 1-12
  unit?: string;
  service?: string;
  serviceId?: string;
  orgao?: string;
  // Atendimento (presencial) ou Canal (digital)
  channelScore?: number;
  channelImprovements: string[]; // critérios marcados em "melhoria" + "por que não 10"
  channelHighlights: string[]; // critérios "o que mais gostou"
  // Serviço
  serviceScore?: number;
  serviceImprovements: string[];
  serviceHighlights: string[];
  comment?: string;
}

export interface Dataset {
  evaluations: Evaluation[];
  loadedAt: number;
  rawCounts: Record<Channel, number>;
}

export type NpsZone = "excelencia" | "qualidade" | "aperfeicoamento" | "critica";

export const ZONE_LABEL: Record<NpsZone, string> = {
  excelencia: "Excelência",
  qualidade: "Qualidade",
  aperfeicoamento: "Aperfeiçoamento",
  critica: "Crítica",
};

export const ZONE_COLOR: Record<NpsZone, string> = {
  excelencia: "var(--success)",
  qualidade: "var(--gold)",
  aperfeicoamento: "var(--warning)",
  critica: "var(--danger)",
};
