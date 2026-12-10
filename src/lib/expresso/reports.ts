import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { Evaluation, Channel } from "./types";
import { CHANNEL_LABEL, CHANNEL_SHORT, ZONE_LABEL } from "./types";
import { computeNps, formatNps } from "./nps";
import { npsGeneral, npsFromEvals, groupBy } from "./store";
import { periodLabel as fmtPeriod, type MonthFilter } from "./month-context";

const CHANNELS: Channel[] = ["vapt", "balcao", "web_nao_logado", "web_logado", "app", "whatsapp"];

function periodLabel(month: MonthFilter): string {
  return fmtPeriod(month);
}

function header(doc: jsPDF, title: string, period: string) {
  doc.setFillColor(15, 76, 58); // primary-ish dark green
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 22, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("Painel EXPRESSO · Governo de Goiás", 14, 9);
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(title, 14, 16);
  doc.setFontSize(9);
  doc.text(`Período: ${period}`, doc.internal.pageSize.getWidth() - 14, 16, { align: "right" });
  doc.setTextColor(0, 0, 0);
}

function footer(doc: jsPDF) {
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(120);
    const w = doc.internal.pageSize.getWidth();
    const h = doc.internal.pageSize.getHeight();
    doc.text(`Gerado em ${new Date().toLocaleString("pt-BR")}`, 14, h - 8);
    doc.text(`Página ${i} de ${pages}`, w - 14, h - 8, { align: "right" });
  }
}

function fmtPct(n: number) {
  return `${n.toFixed(2)}%`;
}

// ------ Relatório 1: Tabela executiva por canal ------
export function generateExecutiveByChannelPDF(evals: Evaluation[], month: MonthFilter) {
  const period = periodLabel(month);
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  header(doc, "Tabela Executiva por Canal", period);

  const rows = CHANNELS.map((c) => {
    const sub = evals.filter((e) => e.channel === c);
    const g = npsGeneral(sub);
    const ch = npsFromEvals(sub, "channelScore");
    const sv = npsFromEvals(sub, "serviceScore");
    return [
      CHANNEL_LABEL[c],
      sub.length.toLocaleString("pt-BR"),
      ch.total ? formatNps(ch.nps) : "—",
      sv.total ? formatNps(sv.nps) : "—",
      g.total ? formatNps(g.nps) : "—",
      g.total ? ZONE_LABEL[g.zone] : "—",
      g.total ? fmtPct(g.promoterPct) : "—",
      g.total ? fmtPct(g.neutralPct) : "—",
      g.total ? fmtPct(g.detractorPct) : "—",
    ];
  });

  const total = evals.length;
  const totG = npsGeneral(evals);
  rows.push([
    "TOTAL CONSOLIDADO",
    total.toLocaleString("pt-BR"),
    formatNps(npsFromEvals(evals, "channelScore").nps),
    formatNps(npsFromEvals(evals, "serviceScore").nps),
    formatNps(totG.nps),
    ZONE_LABEL[totG.zone],
    fmtPct(totG.promoterPct),
    fmtPct(totG.neutralPct),
    fmtPct(totG.detractorPct),
  ]);

  autoTable(doc, {
    startY: 28,
    head: [
      [
        "Canal",
        "Aval.",
        "NPS Atend./Canal",
        "NPS Serviço",
        "NPS Geral",
        "Zona",
        "% Prom.",
        "% Neutros",
        "% Detrat.",
      ],
    ],
    body: rows,
    styles: { fontSize: 9, cellPadding: 2.5 },
    headStyles: { fillColor: [15, 76, 58], textColor: 255, fontStyle: "bold" },
    alternateRowStyles: { fillColor: [245, 248, 245] },
    didParseCell: (d) => {
      if (d.row.index === rows.length - 1) {
        d.cell.styles.fontStyle = "bold";
        d.cell.styles.fillColor = [230, 240, 232];
      }
    },
  });

  footer(doc);
  doc.save(`tabela-executiva-canais_${slug(period)}.pdf`);
}

// ------ Relatório 2: Tabela executiva por unidade (Vapt Vupt) ------
export function generateExecutiveByUnitPDF(evals: Evaluation[], month: MonthFilter) {
  const period = periodLabel(month);
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  header(doc, "Tabela Executiva por Unidade — Vapt Vupt", period);

  const vapt = evals.filter((e) => e.channel === "vapt" && e.unit);
  const byUnit = groupBy(vapt, (e) => e.unit!);
  const rows = Array.from(byUnit.entries())
    .map(([unit, list]) => {
      const g = npsGeneral(list);
      const ch = npsFromEvals(list, "channelScore");
      const sv = npsFromEvals(list, "serviceScore");
      return {
        unit,
        total: list.length,
        chNps: ch.total ? ch.nps : null,
        svNps: sv.total ? sv.nps : null,
        gNps: g.total ? g.nps : 0,
        zone: g.total ? ZONE_LABEL[g.zone] : "—",
        prom: g.promoterPct,
        neu: g.neutralPct,
        det: g.detractorPct,
        hasData: g.total > 0,
      };
    })
    .sort((a, b) => (b.gNps ?? -101) - (a.gNps ?? -101));

  if (!rows.length) {
    doc.setFontSize(11);
    doc.text("Nenhuma avaliação com unidade identificada no período.", 14, 40);
  } else {
    autoTable(doc, {
      startY: 28,
      head: [
        [
          "#",
          "Unidade",
          "Aval.",
          "NPS Canal",
          "NPS Serviço",
          "NPS Geral",
          "Zona",
          "% Prom.",
          "% Neutros",
          "% Detrat.",
        ],
      ],
      body: rows.map((r, i) => [
        String(i + 1),
        r.unit,
        r.total.toLocaleString("pt-BR"),
        r.chNps != null ? formatNps(r.chNps) : "—",
        r.svNps != null ? formatNps(r.svNps) : "—",
        r.hasData ? formatNps(r.gNps) : "—",
        r.zone,
        r.hasData ? fmtPct(r.prom) : "—",
        r.hasData ? fmtPct(r.neu) : "—",
        r.hasData ? fmtPct(r.det) : "—",
      ]),
      styles: { fontSize: 8.5, cellPadding: 2 },
      headStyles: { fillColor: [15, 76, 58], textColor: 255, fontStyle: "bold" },
      alternateRowStyles: { fillColor: [245, 248, 245] },
      columnStyles: { 0: { cellWidth: 10 }, 1: { cellWidth: 55 } },
    });
  }

  footer(doc);
  doc.save(`tabela-executiva-unidades_${slug(period)}.pdf`);
}

// ------ Relatório 3: NPS consolidado (atend., serviço, geral, canal, serviços) ------
export function generateNpsReportPDF(evals: Evaluation[], month: MonthFilter) {
  const period = periodLabel(month);
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  header(doc, "Relatório de NPS Consolidado", period);

  // Bloco 1: Indicadores gerais
  const ch = computeNps(evals.map((e) => e.channelScore));
  const sv = computeNps(evals.map((e) => e.serviceScore));
  const ger = npsGeneral(evals);

  autoTable(doc, {
    startY: 28,
    head: [["Indicador", "Avaliações", "NPS", "Zona", "% Prom.", "% Neutros", "% Detrat."]],
    body: [
      [
        "NPS por Atendimento / Canal",
        ch.total.toLocaleString("pt-BR"),
        ch.total ? formatNps(ch.nps) : "—",
        ch.total ? ZONE_LABEL[ch.zone] : "—",
        fmtPct(ch.promoterPct),
        fmtPct(ch.neutralPct),
        fmtPct(ch.detractorPct),
      ],
      [
        "NPS por Serviço prestado",
        sv.total.toLocaleString("pt-BR"),
        sv.total ? formatNps(sv.nps) : "—",
        sv.total ? ZONE_LABEL[sv.zone] : "—",
        fmtPct(sv.promoterPct),
        fmtPct(sv.neutralPct),
        fmtPct(sv.detractorPct),
      ],
      [
        "NPS Geral consolidado",
        ger.total.toLocaleString("pt-BR"),
        ger.total ? formatNps(ger.nps) : "—",
        ger.total ? ZONE_LABEL[ger.zone] : "—",
        fmtPct(ger.promoterPct),
        fmtPct(ger.neutralPct),
        fmtPct(ger.detractorPct),
      ],
    ],
    styles: { fontSize: 9, cellPadding: 2.5 },
    headStyles: { fillColor: [15, 76, 58], textColor: 255, fontStyle: "bold" },
  });

  // Bloco 2: NPS por canal
  const chanRows = CHANNELS.map((c) => {
    const sub = evals.filter((e) => e.channel === c);
    const g = npsGeneral(sub);
    return [
      CHANNEL_LABEL[c],
      sub.length.toLocaleString("pt-BR"),
      g.total ? formatNps(g.nps) : "—",
      g.total ? ZONE_LABEL[g.zone] : "—",
    ];
  });
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  const y1 = (doc as any).lastAutoTable.finalY + 8;
  doc.text("NPS por Canal", 14, y1);
  autoTable(doc, {
    startY: y1 + 2,
    head: [["Canal", "Avaliações", "NPS Geral", "Zona"]],
    body: chanRows,
    styles: { fontSize: 9, cellPadding: 2.5 },
    headStyles: { fillColor: [15, 76, 58], textColor: 255, fontStyle: "bold" },
    alternateRowStyles: { fillColor: [245, 248, 245] },
  });

  // Bloco 3: NPS por serviço (top 25)
  const byService = groupBy(
    evals.filter((e) => e.service && e.serviceScore != null),
    (e) => e.service!,
  );
  const svcRows = Array.from(byService.entries())
    .map(([service, list]) => {
      const g = computeNps(list.map((e) => e.serviceScore));
      return { service, total: g.total, nps: g.nps, zone: g.zone, hasData: g.total > 0 };
    })
    .filter((r) => r.hasData)
    .sort((a, b) => b.total - a.total)
    .slice(0, 25);

  const y2 = (doc as any).lastAutoTable.finalY + 8;
  doc.setFont("helvetica", "bold");
  doc.text(`NPS por Serviço (Top ${svcRows.length})`, 14, y2);
  if (svcRows.length) {
    autoTable(doc, {
      startY: y2 + 2,
      head: [["Serviço", "Aval.", "NPS", "Zona"]],
      body: svcRows.map((r) => [
        r.service,
        r.total.toLocaleString("pt-BR"),
        formatNps(r.nps),
        ZONE_LABEL[r.zone],
      ]),
      styles: { fontSize: 8.5, cellPadding: 2 },
      headStyles: { fillColor: [15, 76, 58], textColor: 255, fontStyle: "bold" },
      alternateRowStyles: { fillColor: [245, 248, 245] },
      columnStyles: { 0: { cellWidth: 110 } },
    });
  } else {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text("Sem serviços avaliados no período.", 14, y2 + 8);
  }

  footer(doc);
  doc.save(`nps-consolidado_${slug(period)}.pdf`);
}

function slug(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export const REPORTS = [
  {
    id: "exec-channel",
    title: "Tabela Executiva por Canal",
    description:
      "Consolidado por canal: volume, NPS atendimento, serviço, geral, zona e composição (promotores/neutros/detratores).",
    run: generateExecutiveByChannelPDF,
  },
  {
    id: "exec-unit",
    title: "Tabela Executiva por Unidade (Vapt Vupt)",
    description:
      "Detalhamento por unidade física do Vapt Vupt no período selecionado, ordenado por NPS Geral.",
    run: generateExecutiveByUnitPDF,
  },
  {
    id: "nps",
    title: "Relatório de NPS Consolidado",
    description:
      "NPS por atendimento, por serviço, geral, por canal e por serviços (top 25 por volume) do período selecionado.",
    run: generateNpsReportPDF,
  },
] as const;
