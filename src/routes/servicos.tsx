import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  useDataset,
  useEvaluations,
  npsFromEvals,
  npsGeneral,
  groupBy,
  rankCriteria,
} from "@/lib/expresso/store";
import { formatNps, isLowSample } from "@/lib/expresso/nps";
import { Section, PageHeader, LoadingState } from "@/components/expresso/Section";
import { LowSampleBadge } from "@/components/expresso/ZoneBadge";
import { CHANNEL_SHORT, isDigitalChannel, type DigitalChannel } from "@/lib/expresso/types";
import { Search, Printer, FileSpreadsheet, Building2 } from "lucide-react";
import { exportToXlsx } from "@/lib/expresso/xlsx-export";
import { ORGAO_NAO_IDENTIFICADO } from "@/lib/expresso/servicos";

import { useSort, SortHeader } from "@/components/expresso/sortable";

export const Route = createFileRoute("/servicos")({
  head: () => ({
    meta: [
      { title: "Serviços Avaliados · Painel EXPRESSO" },
      {
        name: "description",
        content:
          "Serviços Avaliados: indicadores e informações do Painel Executivo de Monitoramento das Avaliações no EXPRESSO, Governo de Goiás.",
      },
      { property: "og:title", content: "Serviços Avaliados · Painel EXPRESSO" },
      {
        property: "og:description",
        content:
          "Serviços Avaliados: indicadores e informações do Painel Executivo de Monitoramento das Avaliações no EXPRESSO, Governo de Goiás.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ServicosPage,
});

type ServicoZone = "aperfeicoamento" | "qualidade" | "excelencia";

const ZONE_INFO: Record<ServicoZone, { label: string; bg: string; fg: string; range: string }> = {
  aperfeicoamento: {
    label: "Em Aperfeiçoamento",
    bg: "#FFFF00",
    fg: "#1a1a1a",
    range: "NPS Geral de 0 a 49,99",
  },
  qualidade: { label: "Qualidade", bg: "#E1EEDA", fg: "#1a1a1a", range: "NPS Geral de 50 a 74,99" },
  excelencia: { label: "Excelência", bg: "#A9D08E", fg: "#1a1a1a", range: "NPS Geral de 75 a 100" },
};

function classifyServicoZone(nps: number): ServicoZone {
  // Trata números decimais — entrada já numérica; valores negativos caem em Aperfeiçoamento.
  if (nps >= 75) return "excelencia";
  if (nps >= 50) return "qualidade";
  return "aperfeicoamento";
}

function ServicoZoneBadge({ zone }: { zone: ServicoZone }) {
  const info = ZONE_INFO[zone];
  return (
    <span
      className="inline-flex items-center rounded-full border border-black/10 px-2.5 py-0.5 text-xs font-semibold"
      style={
        {
          backgroundColor: info.bg,
          color: info.fg,
          printColorAdjust: "exact",
          WebkitPrintColorAdjust: "exact",
        } as React.CSSProperties
      }
    >
      {info.label}
    </span>
  );
}

function ZoneLegend() {
  return (
    <div className="no-print-hidden rounded-xl border border-border bg-card p-4">
      <p className="mb-2 text-xs font-bold text-foreground">
        Zona de classificação calculada com base no NPS Geral do serviço.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        {(["aperfeicoamento", "qualidade", "excelencia"] as ServicoZone[]).map((z) => {
          const info = ZONE_INFO[z];
          return (
            <div
              key={z}
              className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-1 text-xs"
            >
              <span
                className="inline-block h-3.5 w-3.5 rounded border border-black/10"
                style={
                  {
                    backgroundColor: info.bg,
                    printColorAdjust: "exact",
                    WebkitPrintColorAdjust: "exact",
                  } as React.CSSProperties
                }
              />
              <span className="font-semibold">{info.label}:</span>
              <span className="text-muted-foreground">{info.range}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ServicosPage() {
  const { data, isLoading } = useDataset();
  const all = useEvaluations();
  const [q, setQ] = useState("");
  const [chFilter, setChFilter] = useState<"all" | DigitalChannel>("all");
  const [zoneFilter, setZoneFilter] = useState<"all" | ServicoZone>("all");
  const [orgaoFilter, setOrgaoFilter] = useState<string>("__all__");

  const evals = all.filter((e) => isDigitalChannel(e.channel));
  const filtered = chFilter === "all" ? evals : evals.filter((e) => e.channel === chFilter);

  const grouped = groupBy(filtered, (e) => `${e.service}|${e.channel}`);
  const rows = useMemo(() => {
    return Array.from(grouped.entries())
      .map(([key, list]) => {
        const [service, channel] = key.split("|");
        const c = npsFromEvals(list, "channelScore");
        const s = npsFromEvals(list, "serviceScore");
        const g = npsGeneral(list);
        const sz: ServicoZone | null = g.total ? classifyServicoZone(g.nps) : null;
        const imp = rankCriteria(list, "imp")[0]?.label;
        const high = rankCriteria(list, "high")[0]?.label;
        const orgao = list.find((e) => e.orgao)?.orgao ?? ORGAO_NAO_IDENTIFICADO;
        return {
          service,
          channel: channel as DigitalChannel,
          total: list.length,
          c,
          s,
          g,
          sz,
          imp,
          high,
          orgao,
        };
      })
      .filter((r) => r.service && r.service !== "undefined")
      .sort((a, b) => b.total - a.total);
  }, [grouped]);

  const orgaoOptions = useMemo(() => {
    const set = new Set<string>();
    for (const r of rows) set.add(r.orgao);
    return Array.from(set).sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [rows]);

  const baseVisible = rows
    .filter((r) => r.service?.toLowerCase().includes(q.toLowerCase()))
    .filter((r) => zoneFilter === "all" || r.sz === zoneFilter)
    .filter((r) => orgaoFilter === "__all__" || r.orgao === orgaoFilter);
  const accessors = useMemo(
    () => ({
      service: (r: (typeof rows)[number]) => r.service ?? "",
      channel: (r: (typeof rows)[number]) => CHANNEL_SHORT[r.channel],
      total: (r: (typeof rows)[number]) => r.total,
      c: (r: (typeof rows)[number]) => (r.c.total ? r.c.nps : null),
      s: (r: (typeof rows)[number]) => (r.s.total ? r.s.nps : null),
      g: (r: (typeof rows)[number]) => (r.g.total ? r.g.nps : null),
      det: (r: (typeof rows)[number]) => r.g.detractorPct,
      neu: (r: (typeof rows)[number]) => r.g.neutralPct,
      pro: (r: (typeof rows)[number]) => r.g.promoterPct,
      zone: (r: (typeof rows)[number]) => r.sz ?? "",
      orgao: (r: (typeof rows)[number]) => r.orgao ?? "",
      imp: (r: (typeof rows)[number]) => r.imp ?? "",
      high: (r: (typeof rows)[number]) => r.high ?? "",
    }),
    [],
  );
  const { sorted: visible, key: sortKey, dir: sortDir, onSort } = useSort(baseVisible, accessors);

  if (isLoading || !data) return <LoadingState />;

  return (
    <div className="space-y-6 print-area">
      <PageHeader
        title="Serviços Avaliados"
        source="Aba 'Canais Digitais' — coluna AP (nomeServico)"
        description="Análise consolidada dos serviços prestados nos canais digitais."
      />

      <ZoneLegend />

      <Section
        title="Tabela detalhada de serviços"
        subtitle={`${visible.length} de ${rows.length} serviços únicos`}
        action={
          <div className="no-print flex flex-wrap items-center gap-2">
            <select
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value as any)}
              className="rounded-lg border border-input bg-background px-3 py-1.5 text-sm"
            >
              <option value="all">Todas as zonas</option>
              <option value="excelencia">Excelência</option>
              <option value="qualidade">Qualidade</option>
              <option value="aperfeicoamento">Em Aperfeiçoamento</option>
            </select>
            <select
              value={chFilter}
              onChange={(e) => setChFilter(e.target.value as any)}
              className="rounded-lg border border-input bg-background px-3 py-1.5 text-sm"
            >
              <option value="all">Todos os canais</option>
              <option value="web_logado">Web Logado</option>
              <option value="whatsapp">WhatsApp</option>
              <option value="app">App</option>
            </select>
            <div className="relative">
              <Building2 className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <select
                value={orgaoFilter}
                onChange={(e) => setOrgaoFilter(e.target.value)}
                className="w-56 appearance-none rounded-lg border border-input bg-background py-1.5 pl-8 pr-3 text-sm outline-none focus:border-primary"
                title="Filtrar por órgão responsável"
              >
                <option value="__all__">Todos os órgãos</option>
                {orgaoOptions.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Buscar serviço…"
                className="w-56 rounded-lg border border-input bg-background py-1.5 pl-8 pr-3 text-sm outline-none focus:border-primary"
              />
            </div>
            <button
              type="button"
              onClick={() =>
                exportToXlsx({
                  baseName: "servicos-avaliados",
                  sheets: [
                    {
                      name: "Serviços",
                      rows: visible.map((r) => ({
                        Serviço: r.service,
                        "Órgão responsável": r.orgao ?? "",
                        Canal: CHANNEL_SHORT[r.channel],
                        Avaliações: r.total,
                        "NPS Canal": r.c.total ? Number(r.c.nps.toFixed(2)) : "",
                        "NPS Serviço": r.s.total ? Number(r.s.nps.toFixed(2)) : "",
                        "NPS Geral": r.g.total ? Number(r.g.nps.toFixed(2)) : "",
                        "% 0-6": Number(r.g.detractorPct.toFixed(2)),
                        "% 7-8": Number(r.g.neutralPct.toFixed(2)),
                        "% 9-10": Number(r.g.promoterPct.toFixed(2)),
                        Zona: r.sz ? ZONE_INFO[r.sz].label : "",
                        "Top melhoria": r.imp ?? "",
                        "Top destaque": r.high ?? "",
                      })),
                    },
                  ],
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-input bg-background px-3 py-1.5 text-sm hover:bg-secondary"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" /> Exportar Excel
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-input bg-background px-3 py-1.5 text-sm hover:bg-secondary"
            >
              <Printer className="h-3.5 w-3.5" /> Imprimir
            </button>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <SortHeader
                  label="Serviço"
                  sortKey="service"
                  activeKey={sortKey}
                  dir={sortDir}
                  onSort={onSort}
                />
                <SortHeader
                  label="Órgão responsável"
                  sortKey="orgao"
                  activeKey={sortKey}
                  dir={sortDir}
                  onSort={onSort}
                />
                <SortHeader
                  label="Canal"
                  sortKey="channel"
                  activeKey={sortKey}
                  dir={sortDir}
                  onSort={onSort}
                />
                <SortHeader
                  label="Aval."
                  sortKey="total"
                  activeKey={sortKey}
                  dir={sortDir}
                  onSort={onSort}
                />
                <SortHeader
                  label="NPS Canal"
                  sortKey="c"
                  activeKey={sortKey}
                  dir={sortDir}
                  onSort={onSort}
                />
                <SortHeader
                  label="NPS Serv."
                  sortKey="s"
                  activeKey={sortKey}
                  dir={sortDir}
                  onSort={onSort}
                />
                <SortHeader
                  label="NPS Geral"
                  sortKey="g"
                  activeKey={sortKey}
                  dir={sortDir}
                  onSort={onSort}
                />
                <SortHeader
                  label="% 0–6"
                  sortKey="det"
                  activeKey={sortKey}
                  dir={sortDir}
                  onSort={onSort}
                />
                <SortHeader
                  label="% 7–8"
                  sortKey="neu"
                  activeKey={sortKey}
                  dir={sortDir}
                  onSort={onSort}
                />
                <SortHeader
                  label="% 9–10"
                  sortKey="pro"
                  activeKey={sortKey}
                  dir={sortDir}
                  onSort={onSort}
                />
                <SortHeader
                  label="Zona"
                  sortKey="zone"
                  activeKey={sortKey}
                  dir={sortDir}
                  onSort={onSort}
                />
                <SortHeader
                  label="Top melhoria"
                  sortKey="imp"
                  activeKey={sortKey}
                  dir={sortDir}
                  onSort={onSort}
                />
                <SortHeader
                  label="Top destaque"
                  sortKey="high"
                  activeKey={sortKey}
                  dir={sortDir}
                  onSort={onSort}
                />
              </tr>
            </thead>
            <tbody>
              {visible.map((r, i) => (
                <tr
                  key={i}
                  className="border-b border-border/60 last:border-0 hover:bg-secondary/40"
                >
                  <td className="py-2.5 pr-3 font-medium">{r.service}</td>
                  <td className="py-2.5 pr-3 text-muted-foreground">{r.orgao ?? "—"}</td>
                  <td className="py-2.5 pr-3">
                    <span className="rounded bg-secondary px-2 py-0.5 text-xs">
                      {CHANNEL_SHORT[r.channel]}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3">
                    <span className="inline-flex items-center gap-1.5">
                      {r.total} {isLowSample(r.total) && <LowSampleBadge />}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3">{r.c.total ? formatNps(r.c.nps) : "—"}</td>
                  <td className="py-2.5 pr-3">{r.s.total ? formatNps(r.s.nps) : "—"}</td>
                  <td className="py-2.5 pr-3 font-semibold">
                    {r.g.total ? formatNps(r.g.nps) : "—"}
                  </td>
                  <td className="py-2.5 pr-3 text-destructive">{r.g.detractorPct.toFixed(2)}%</td>
                  <td className="py-2.5 pr-3 text-warning">{r.g.neutralPct.toFixed(2)}%</td>
                  <td className="py-2.5 pr-3 text-success">{r.g.promoterPct.toFixed(2)}%</td>
                  <td className="py-2.5 pr-3">{r.sz ? <ServicoZoneBadge zone={r.sz} /> : "—"}</td>
                  <td className="py-2.5 pr-3 text-xs text-muted-foreground">{r.imp ?? "—"}</td>
                  <td className="py-2.5 pr-3 text-xs text-muted-foreground">{r.high ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}
