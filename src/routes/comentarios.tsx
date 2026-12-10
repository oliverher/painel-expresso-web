import { createFileRoute } from "@tanstack/react-router";
import { useDataset, useEvaluations } from "@/lib/expresso/store";
import {
  classifySentiment,
  isValidComment,
  sentimentScore,
  type Sentiment,
} from "@/lib/expresso/sentiment";
import { maskPII } from "@/lib/expresso/mask-pii";
import { Section, PageHeader, LoadingState } from "@/components/expresso/Section";
import { CommentsAccessGate } from "@/components/expresso/CommentsAccessGate";
import { CHANNEL_SHORT, isDigitalChannel, type Channel } from "@/lib/expresso/types";
import { useEffect, useMemo, useState } from "react";
import {
  Search,
  MessageSquareQuote,
  Printer,
  FileSpreadsheet,
  Building2,
  ChevronDown,
} from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { exportToXlsx } from "@/lib/expresso/xlsx-export";
import { ORGAO_NAO_IDENTIFICADO } from "@/lib/expresso/servicos";

export const Route = createFileRoute("/comentarios")({
  head: () => ({
    meta: [
      { title: "Comentários dos Cidadãos · Painel EXPRESSO" },
      {
        name: "description",
        content:
          "Comentários dos Cidadãos: indicadores e informações do Painel Executivo de Monitoramento das Avaliações no EXPRESSO, Governo de Goiás.",
      },
      { property: "og:title", content: "Comentários dos Cidadãos · Painel EXPRESSO" },
      {
        property: "og:description",
        content:
          "Comentários dos Cidadãos: indicadores e informações do Painel Executivo de Monitoramento das Avaliações no EXPRESSO, Governo de Goiás.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ComentariosPageGated,
});

function formatCommentDate(v?: string): string | null {
  if (!v) return null;
  const s = String(v).trim();
  if (!s) return null;
  // ISO or parseable
  const t = Date.parse(s);
  if (isFinite(t)) {
    const d = new Date(t);
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    return `${dd}/${mm}/${d.getFullYear()}`;
  }
  // dd/mm/yyyy already
  const m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  if (m) return `${m[1].padStart(2, "0")}/${m[2].padStart(2, "0")}/${m[3]}`;
  return null;
}

function ComentariosPageGated() {
  return (
    <CommentsAccessGate>
      <ComentariosPage />
    </CommentsAccessGate>
  );
}

function ComentariosPage() {
  const { data, isLoading } = useDataset();
  const evals = useEvaluations();
  const [q, setQ] = useState("");
  const [chSel, setChSel] = useState<Channel[]>([]); // vazio = todos os canais
  const [classF, setClassF] = useState<"all" | Sentiment>("all");
  const [svcF, setSvcF] = useState<string>("all");
  const [orgaoF, setOrgaoF] = useState<string>("__all__");

  const chF: "all" | Channel = chSel.length === 1 ? chSel[0] : "all";
  const showServiceFilter = chSel.length === 1 && isDigitalChannel(chSel[0]);
  const showOrgaoFilter = showServiceFilter;

  // Reset filtros quando o canal não suporta
  useEffect(() => {
    if (!showServiceFilter && svcF !== "all") setSvcF("all");
  }, [showServiceFilter, svcF]);
  useEffect(() => {
    if (!showOrgaoFilter && orgaoF !== "__all__") setOrgaoF("__all__");
  }, [showOrgaoFilter, orgaoF]);

  const orgaoOptions = useMemo(() => {
    if (!showOrgaoFilter) return [] as string[];
    const set = new Set<string>();
    for (const e of evals) {
      if (e.channel !== chF) continue;
      set.add(e.orgao || ORGAO_NAO_IDENTIFICADO);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [evals, chF, showOrgaoFilter]);

  // Ao trocar de órgão, se o serviço selecionado não pertencer mais a esse órgão, resetar
  const serviceOptions = useMemo(() => {
    if (!showServiceFilter) return [] as string[];
    const set = new Set<string>();
    for (const e of evals) {
      if (e.channel !== chF) continue;
      if (orgaoF !== "__all__" && (e.orgao || ORGAO_NAO_IDENTIFICADO) !== orgaoF) continue;
      if (e.service && e.service.trim() && e.service !== "Não se aplica") {
        set.add(e.service.trim());
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [evals, chF, orgaoF, showServiceFilter]);

  useEffect(() => {
    if (svcF !== "all" && !serviceOptions.includes(svcF)) setSvcF("all");
  }, [serviceOptions, svcF]);

  const list = useMemo(() => {
    return evals
      .filter((e) => isValidComment(e.comment))
      .map((e) => {
        const score = e.channelScore ?? e.serviceScore;
        const cl = classifySentiment(e.comment, sentimentScore(e));
        return { ...e, score, cl };
      })
      .filter((e) => chSel.length === 0 || chSel.includes(e.channel))
      .filter((e) => classF === "all" || e.cl === classF)
      .filter(
        (e) =>
          !showOrgaoFilter ||
          orgaoF === "__all__" ||
          (e.orgao || ORGAO_NAO_IDENTIFICADO) === orgaoF,
      )
      .filter((e) => !showServiceFilter || svcF === "all" || (e.service ?? "").trim() === svcF)
      .filter((e) => !q || e.comment!.toLowerCase().includes(q.toLowerCase()))
      .reverse();
  }, [evals, q, chSel, classF, svcF, orgaoF, showServiceFilter, showOrgaoFilter]);

  if (isLoading || !data) return <LoadingState />;

  const channels: Channel[] = ["vapt", "balcao", "web_nao_logado", "web_logado", "app", "whatsapp"];

  return (
    <div className="space-y-6 print-area">
      <div className="flex items-start justify-between gap-3">
        <PageHeader
          title="Comentários dos Cidadãos"
          description="Comentários abertos exibidos sempre de forma anonimizada."
          source="Todas as abas — coluna 'Deixe aqui seu comentário'"
        />
        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              const ok = exportToXlsx({
                baseName: "comentarios-cidadaos",
                sheets: [
                  {
                    name: "Comentários",
                    rows: list.map((e) => ({
                      Data: formatCommentDate(e.date) ?? "",
                      Canal: CHANNEL_SHORT[e.channel],
                      Unidade: e.unit ?? "",
                      "Órgão responsável": isDigitalChannel(e.channel)
                        ? e.orgao || ORGAO_NAO_IDENTIFICADO
                        : "",
                      Serviço: e.service ?? "",
                      Nota: e.score ?? "",
                      Sentimento: e.cl ?? "",
                      Comentário: maskPII(e.comment ?? ""),
                    })),
                  },
                ],
              });
              void ok;
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-input bg-background px-3 py-1.5 text-sm font-medium text-foreground shadow-sm hover:bg-secondary"
          >
            <FileSpreadsheet className="h-4 w-4" /> Exportar Excel
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg border border-input bg-background px-3 py-1.5 text-sm font-medium text-foreground shadow-sm hover:bg-secondary"
          >
            <Printer className="h-4 w-4" /> Imprimir
          </button>
        </div>
      </div>

      <Section title="Filtro de Comentários">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Palavra-chave…"
              className="w-64 rounded-lg border border-input bg-background py-1.5 pl-8 pr-3 text-sm"
            />
          </div>
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="inline-flex min-w-[13rem] items-center justify-between gap-2 rounded-lg border border-input bg-background px-3 py-1.5 text-sm text-foreground hover:bg-secondary/50"
                title="Selecionar um ou mais canais"
              >
                <span className="truncate">
                  {chSel.length === 0 || chSel.length === channels.length
                    ? "Todos os canais"
                    : chSel.length === 1
                      ? CHANNEL_SHORT[chSel[0]]
                      : chSel.length === 2
                        ? chSel.map((c) => CHANNEL_SHORT[c]).join(", ")
                        : `${chSel.length} canais selecionados`}
                </span>
                <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
              </button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-64 p-2">
              <label className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-secondary/60">
                <Checkbox
                  checked={chSel.length === 0 || chSel.length === channels.length}
                  onCheckedChange={() => setChSel([])}
                />
                <span className="font-medium">Todos os canais</span>
              </label>
              <div className="my-1 h-px bg-border" />
              {channels.map((c) => {
                const checked = chSel.includes(c);
                return (
                  <label
                    key={c}
                    className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-secondary/60"
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={() => {
                        setChSel((prev) => {
                          const next = prev.includes(c)
                            ? prev.filter((x) => x !== c)
                            : [...prev, c];
                          return next.length === channels.length ? [] : next;
                        });
                      }}
                    />
                    <span>{CHANNEL_SHORT[c]}</span>
                  </label>
                );
              })}
            </PopoverContent>
          </Popover>

          <select
            value={classF}
            onChange={(e) => setClassF(e.target.value as any)}
            className="rounded-lg border border-input bg-background px-3 py-1.5 text-sm"
          >
            <option value="all">Todo sentimento</option>
            <option value="positivo">Positivos</option>
            <option value="neutro">Neutros</option>
            <option value="negativo">Negativos</option>
          </select>
          {showOrgaoFilter && (
            <div className="relative">
              <Building2 className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <select
                value={orgaoF}
                onChange={(e) => setOrgaoF(e.target.value)}
                className="w-56 appearance-none rounded-lg border border-input bg-background py-1.5 pl-8 pr-3 text-sm"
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
          )}
          {showServiceFilter && (
            <select
              value={svcF}
              onChange={(e) => setSvcF(e.target.value)}
              className="max-w-xs rounded-lg border border-input bg-background px-3 py-1.5 text-sm"
              title="Filtrar por serviço"
            >
              <option value="all">Todos os serviços</option>
              {serviceOptions.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          )}
          <span className="ml-auto text-xs text-muted-foreground">{list.length} comentários</span>
        </div>
      </Section>

      <Section title="Comentários" subtitle="Exibidos do mais recente para o mais antigo">
        <ul className="space-y-3">
          {list.slice(0, 200).map((e, i) => (
            <li key={i} className="rounded-xl border border-border bg-secondary/20 p-4">
              <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full bg-primary/10 px-2 py-0.5 font-medium text-primary-dark">
                  {CHANNEL_SHORT[e.channel]}
                </span>
                {e.unit && (
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-muted-foreground">
                    {e.unit}
                  </span>
                )}
                {e.service && e.service !== "Não se aplica" && (
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-muted-foreground">
                    {e.service}
                  </span>
                )}
                <span className="text-muted-foreground">Nota {e.score ?? "—"}</span>
                {e.cl && (
                  <span
                    className={`rounded-full px-2 py-0.5 font-semibold ${e.cl === "positivo" ? "bg-success/15 text-success" : e.cl === "negativo" ? "bg-destructive/15 text-destructive" : "bg-gold/20 text-gold-foreground"}`}
                  >
                    {e.cl}
                  </span>
                )}
                {formatCommentDate(e.date) && (
                  <span className="text-muted-foreground">{formatCommentDate(e.date)}</span>
                )}
              </div>
              <p className="flex gap-2 text-sm text-foreground">
                <MessageSquareQuote className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                {maskPII(e.comment)}
              </p>
            </li>
          ))}
          {!list.length && (
            <li className="py-8 text-center text-sm text-muted-foreground">
              Nenhum comentário com esses filtros.
            </li>
          )}
        </ul>
        {list.length > 200 && (
          <p className="mt-3 text-center text-xs text-muted-foreground">
            Exibindo os 200 primeiros. Refine os filtros para ver mais.
          </p>
        )}
      </Section>
    </div>
  );
}
