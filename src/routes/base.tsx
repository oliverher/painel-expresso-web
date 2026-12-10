import { createFileRoute } from "@tanstack/react-router";
import { useDataset, useEvaluations } from "@/lib/expresso/store";
import { classify } from "@/lib/expresso/nps";
import { Section, PageHeader, LoadingState } from "@/components/expresso/Section";
import { CHANNEL_SHORT, type Channel } from "@/lib/expresso/types";
import { useMemo, useState } from "react";
import { Search, FileDown } from "lucide-react";
import * as XLSX from "xlsx";

export const Route = createFileRoute("/base")({
  head: () => ({
    meta: [
      { title: "Base de Dados · Painel EXPRESSO" },
      {
        name: "description",
        content:
          "Base de Dados: indicadores e informações do Painel Executivo de Monitoramento das Avaliações no EXPRESSO, Governo de Goiás.",
      },
      { property: "og:title", content: "Base de Dados · Painel EXPRESSO" },
      {
        property: "og:description",
        content:
          "Base de Dados: indicadores e informações do Painel Executivo de Monitoramento das Avaliações no EXPRESSO, Governo de Goiás.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BasePage,
});

const PAGE = 50;

function BasePage() {
  const { data, isLoading } = useDataset();
  const evals = useEvaluations();
  const [q, setQ] = useState("");
  const [chF, setChF] = useState<"all" | Channel>("all");
  const [page, setPage] = useState(1);

  const rows = useMemo(() => {
    return evals
      .filter((e) => chF === "all" || e.channel === chF)
      .filter(
        (e) =>
          !q ||
          e.unit?.toLowerCase().includes(q.toLowerCase()) ||
          e.service?.toLowerCase().includes(q.toLowerCase()) ||
          e.comment?.toLowerCase().includes(q.toLowerCase()),
      );
  }, [evals, q, chF]);

  if (isLoading || !data) return <LoadingState />;

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE));
  const view = rows.slice((page - 1) * PAGE, page * PAGE);

  function buildExport() {
    return rows.map((e) => ({
      canal: CHANNEL_SHORT[e.channel],
      unidade: e.unit ?? "",
      servico: e.service ?? "",
      nota_canal: e.channelScore ?? "",
      nota_servico: e.serviceScore ?? "",
      classificacao_canal: classify(e.channelScore) ?? "",
      classificacao_servico: classify(e.serviceScore) ?? "",
      criterios_melhoria: [...e.channelImprovements, ...e.serviceImprovements].join("; "),
      criterios_destaque: [...e.channelHighlights, ...e.serviceHighlights].join("; "),
      comentario: e.comment ?? "",
    }));
  }

  function exportCsv() {
    const data = buildExport();
    const ws = XLSX.utils.json_to_sheet(data);
    const csv = XLSX.utils.sheet_to_csv(ws);
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
    triggerDownload(blob, "base-expresso.csv");
  }
  function exportXlsx() {
    const data = buildExport();
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Base");
    const out = XLSX.write(wb, { type: "array", bookType: "xlsx" });
    triggerDownload(new Blob([out], { type: "application/octet-stream" }), "base-expresso.xlsx");
  }
  function triggerDownload(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const channels: Channel[] = ["vapt", "balcao", "web_nao_logado", "web_logado", "app", "whatsapp"];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Base de Dados Tratada"
        description="Visualização técnica da base. Sem CPF, nome, IP ou e-mail."
      />

      <Section
        title={`${rows.length.toLocaleString("pt-BR")} registros`}
        subtitle="Busque, filtre, pagine ou exporte a base"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(1);
                }}
                placeholder="Buscar…"
                className="w-56 rounded-lg border border-input bg-background py-1.5 pl-8 pr-3 text-sm"
              />
            </div>
            <select
              value={chF}
              onChange={(e) => {
                setChF(e.target.value as any);
                setPage(1);
              }}
              className="rounded-lg border border-input bg-background px-3 py-1.5 text-sm"
            >
              <option value="all">Todos os canais</option>
              {channels.map((c) => (
                <option key={c} value={c}>
                  {CHANNEL_SHORT[c]}
                </option>
              ))}
            </select>
            <button
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-sm hover:bg-secondary"
            >
              <FileDown className="h-3.5 w-3.5" />
              CSV
            </button>
            <button
              onClick={exportXlsx}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:opacity-90"
            >
              <FileDown className="h-3.5 w-3.5" />
              Excel
            </button>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="py-2 pr-3">Canal</th>
                <th className="py-2 pr-3">Unidade</th>
                <th className="py-2 pr-3">Serviço</th>
                <th className="py-2 pr-3">Nota canal</th>
                <th className="py-2 pr-3">Nota serv.</th>
                <th className="py-2 pr-3">Class.</th>
                <th className="py-2 pr-3">Critérios melhoria</th>
                <th className="py-2 pr-3">Critérios destaque</th>
                <th className="py-2 pr-3">Comentário</th>
              </tr>
            </thead>
            <tbody>
              {view.map((e, i) => {
                const cl = classify(e.channelScore ?? e.serviceScore);
                return (
                  <tr key={i} className="border-b border-border/60 last:border-0 align-top">
                    <td className="py-2 pr-3">
                      <span className="rounded bg-secondary px-2 py-0.5 text-xs">
                        {CHANNEL_SHORT[e.channel]}
                      </span>
                    </td>
                    <td className="py-2 pr-3">{e.unit ?? "—"}</td>
                    <td className="py-2 pr-3">{e.service ?? "—"}</td>
                    <td className="py-2 pr-3">{e.channelScore ?? "—"}</td>
                    <td className="py-2 pr-3">{e.serviceScore ?? "—"}</td>
                    <td className="py-2 pr-3">
                      <span className="text-xs">{cl ?? "—"}</span>
                    </td>
                    <td className="py-2 pr-3 text-xs text-muted-foreground max-w-xs">
                      {[...e.channelImprovements, ...e.serviceImprovements].join("; ") || "—"}
                    </td>
                    <td className="py-2 pr-3 text-xs text-muted-foreground max-w-xs">
                      {[...e.channelHighlights, ...e.serviceHighlights].join("; ") || "—"}
                    </td>
                    <td className="py-2 pr-3 max-w-sm text-xs">{e.comment ?? "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            Página {page} de {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-lg border border-border bg-card px-3 py-1 disabled:opacity-50"
            >
              Anterior
            </button>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-border bg-card px-3 py-1 disabled:opacity-50"
            >
              Próxima
            </button>
          </div>
        </div>
      </Section>
    </div>
  );
}
