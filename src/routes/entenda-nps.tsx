import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader } from "@/components/expresso/Section";
import {
  Info,
  ThumbsDown,
  Minus,
  ThumbsUp,
  Calculator,
  Lightbulb,
  Gauge,
  Building2,
  Target,
  Printer,
  X,
  TrendingUp,
  BarChart3,
  Award,
  Users,
  LineChart,
  ServerCog,
  FileSpreadsheet,
} from "lucide-react";
import { exportToXlsx } from "@/lib/expresso/xlsx-export";

export const Route = createFileRoute("/entenda-nps")({
  head: () => ({
    meta: [
      { title: "Entenda o NPS · Painel EXPRESSO" },
      {
        name: "description",
        content:
          "Entenda o NPS: indicadores e informações do Painel Executivo de Monitoramento das Avaliações no EXPRESSO, Governo de Goiás.",
      },
      { property: "og:title", content: "Entenda o NPS · Painel EXPRESSO" },
      {
        property: "og:description",
        content:
          "Entenda o NPS: indicadores e informações do Painel Executivo de Monitoramento das Avaliações no EXPRESSO, Governo de Goiás.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: EntendaNpsPage,
});

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-border bg-card p-6 shadow-sm ${className}`}>
      {children}
    </div>
  );
}

function CardTitle({ icon: Icon, children }: { icon: any; children: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-center gap-2.5">
      <span
        className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gold/15 text-gold-foreground"
        style={{ color: "var(--gold)" }}
      >
        <Icon className="h-5 w-5" />
      </span>
      <h2 className="font-display text-lg font-bold text-primary-dark">{children}</h2>
    </div>
  );
}

function EntendaNpsPage() {
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-6 print-area">
      <PageHeader
        title="Entenda o NPS"
        description="Veja como o indicador é calculado e interpretado no Painel Executivo EXPRESSO."
      />

      <div className="no-print flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-gold px-3 py-1.5 text-sm font-semibold text-gold-foreground hover:opacity-90"
        >
          <Info className="h-4 w-4" /> Ver resumo rápido
        </button>
        <button
          type="button"
          onClick={() =>
            exportToXlsx({
              baseName: "entenda-o-nps",
              sheets: [
                {
                  name: "Zonas NPS",
                  rows: [
                    {
                      Zona: "Excelência",
                      Faixa: "NPS ≥ 75",
                      Descrição: "Alto grau de satisfação; consolidar boas práticas.",
                    },
                    {
                      Zona: "Qualidade",
                      Faixa: "NPS 50 a 74,99",
                      Descrição: "Serviço bem avaliado, mas com espaço para evolução.",
                    },
                    {
                      Zona: "Aperfeiçoamento",
                      Faixa: "NPS 0 a 49,99",
                      Descrição: "Requer ações de melhoria estruturadas.",
                    },
                    {
                      Zona: "Crítica",
                      Faixa: "NPS < 0",
                      Descrição: "Predominância de detratores; ação imediata.",
                    },
                  ],
                },
                {
                  name: "Fórmula",
                  rows: [
                    { Item: "Promotores", Definição: "Notas 9 e 10" },
                    { Item: "Neutros", Definição: "Notas 7 e 8" },
                    { Item: "Detratores", Definição: "Notas 0 a 6" },
                    { Item: "Cálculo", Definição: "NPS = % Promotores − % Detratores" },
                  ],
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

      {/* 1. O que é o NPS */}
      <Card>
        <CardTitle icon={Info}>O que é o NPS?</CardTitle>
        <p className="text-sm leading-relaxed text-foreground/85">
          O NPS é um indicador utilizado para medir a percepção de satisfação dos cidadãos em
          relação aos canais de atendimento e aos serviços avaliados. No Painel Executivo EXPRESSO,
          ele ajuda a identificar pontos de melhoria, pontos de destaque e oportunidades de
          aprimoramento da experiência do cidadão.
        </p>
      </Card>

      {/* 2. Classificação das notas */}
      <div>
        <CardTitle icon={BarChart3}>Como as notas são classificadas?</CardTitle>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-destructive/10 px-2.5 py-1 text-xs font-bold text-destructive">
              <ThumbsDown className="h-3.5 w-3.5" /> Notas 0 a 6
            </div>
            <h3 className="font-display text-base font-bold text-primary-dark">Detratores</h3>
            <p className="mt-1.5 text-sm text-foreground/80">
              Indicam cidadãos insatisfeitos ou que encontraram dificuldades na utilização do canal
              ou do serviço.
            </p>
            <p className="mt-3 text-xs font-semibold text-muted-foreground">
              Classificação no painel: <span className="text-destructive">Pontos de Melhoria</span>
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <div
              className="mb-2 inline-flex items-center gap-2 rounded-full bg-warning/15 px-2.5 py-1 text-xs font-bold"
              style={{ color: "var(--warning)" }}
            >
              <Minus className="h-3.5 w-3.5" /> Notas 7 e 8
            </div>
            <h3 className="font-display text-base font-bold text-primary-dark">Neutros</h3>
            <p className="mt-1.5 text-sm text-foreground/80">
              Indicam uma avaliação intermediária. Essas notas são consideradas no total de
              avaliações, mas não entram no cálculo direto do NPS.
            </p>
            <p className="mt-3 text-xs font-semibold text-muted-foreground">
              Classificação no painel: <span style={{ color: "var(--warning)" }}>Neutros</span>
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <div
              className="mb-2 inline-flex items-center gap-2 rounded-full bg-success/15 px-2.5 py-1 text-xs font-bold"
              style={{ color: "var(--success)" }}
            >
              <ThumbsUp className="h-3.5 w-3.5" /> Notas 9 e 10
            </div>
            <h3 className="font-display text-base font-bold text-primary-dark">Promotores</h3>
            <p className="mt-1.5 text-sm text-foreground/80">
              Indicam cidadãos satisfeitos, que avaliaram positivamente o canal ou o serviço.
            </p>
            <p className="mt-3 text-xs font-semibold text-muted-foreground">
              Classificação no painel:{" "}
              <span style={{ color: "var(--success)" }}>Pontos de Destaque</span>
            </p>
          </div>
        </div>
      </div>

      {/* 3. Cálculo */}
      <Card>
        <CardTitle icon={Calculator}>Como o NPS é calculado?</CardTitle>
        <div
          className="my-3 rounded-xl bg-primary px-6 py-5 text-center font-display text-xl font-bold text-primary-foreground sm:text-2xl"
          style={
            { printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" } as React.CSSProperties
          }
        >
          NPS = % de Promotores − % de Detratores
        </div>
        <p className="text-sm leading-relaxed text-foreground/85">
          O percentual de promotores corresponde às avaliações com notas 9 e 10. O percentual de
          detratores corresponde às avaliações com notas de 0 a 6. As notas 7 e 8 são consideradas
          neutras e não entram diretamente na subtração.
        </p>
      </Card>

      {/* 4. Exemplo prático */}
      <Card>
        <CardTitle icon={Lightbulb}>Exemplo prático</CardTitle>
        <p className="text-sm leading-relaxed text-foreground/85">
          Em um conjunto de <strong>100 avaliações</strong>, se <strong>70 cidadãos</strong> deram
          notas 9 ou 10,
          <strong> 20</strong> deram notas 7 ou 8, e <strong>10</strong> deram notas de 0 a 6, o
          cálculo será:
        </p>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-success/10 p-4 text-center">
            <div className="text-xs font-semibold text-muted-foreground">Promotores</div>
            <div className="font-display text-2xl font-bold" style={{ color: "var(--success)" }}>
              70%
            </div>
          </div>
          <div className="rounded-xl bg-warning/10 p-4 text-center">
            <div className="text-xs font-semibold text-muted-foreground">Neutros</div>
            <div className="font-display text-2xl font-bold" style={{ color: "var(--warning)" }}>
              20%
            </div>
          </div>
          <div className="rounded-xl bg-destructive/10 p-4 text-center">
            <div className="text-xs font-semibold text-muted-foreground">Detratores</div>
            <div className="font-display text-2xl font-bold text-destructive">10%</div>
          </div>
        </div>
        <div
          className="mt-4 rounded-xl bg-gold px-6 py-4 text-center font-display text-lg font-bold text-gold-foreground"
          style={
            { printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" } as React.CSSProperties
          }
        >
          NPS = 70% − 10% = <span className="text-2xl">60</span>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          Nesse exemplo, o NPS do serviço ou canal será 60.
        </p>
      </Card>

      {/* 5. Zonas */}
      <Card>
        <CardTitle icon={Gauge}>Zonas de classificação no painel</CardTitle>
        <div
          className="mt-2 grid grid-cols-1 gap-4 sm:grid-cols-3"
          style={
            { printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" } as React.CSSProperties
          }
        >
          <div
            className="rounded-xl border border-black/10 p-5 shadow-sm"
            style={{ backgroundColor: "#FFFF00", color: "#1a1a1a" }}
          >
            <h3 className="font-display text-base font-bold">Em Aperfeiçoamento</h3>
            <p className="mt-1 text-sm font-semibold">NPS de -100 a 49,99</p>
          </div>
          <div
            className="rounded-xl border border-black/10 p-5 shadow-sm"
            style={{ backgroundColor: "#E1EEDA", color: "#1a1a1a" }}
          >
            <h3 className="font-display text-base font-bold">Qualidade</h3>
            <p className="mt-1 text-sm font-semibold">NPS de 50 a 74,99</p>
          </div>
          <div
            className="rounded-xl border border-black/10 p-5 shadow-sm"
            style={{ backgroundColor: "#A9D08E", color: "#1a1a1a" }}
          >
            <h3 className="font-display text-base font-bold">Excelência</h3>
            <p className="mt-1 text-sm font-semibold">NPS de 75 a 100</p>
          </div>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-foreground/85">
          As zonas de classificação são utilizadas para facilitar a leitura gerencial dos
          resultados. A classificação considera o <strong>NPS Geral</strong>, permitindo identificar
          serviços em estágio de aperfeiçoamento, serviços com qualidade percebida e serviços com
          desempenho de excelência.
        </p>
      </Card>

      {/* 6. Interpretação */}
      <Card>
        <CardTitle icon={Building2}>Como interpretar no contexto dos serviços públicos?</CardTitle>
        <p className="text-sm leading-relaxed text-foreground/85">
          No contexto dos serviços públicos, o NPS deve ser utilizado como um indicador de percepção
          do cidadão. Ele não deve ser analisado isoladamente. A interpretação deve considerar
          também os comentários, os pontos de melhoria, os pontos de destaque, o volume de
          avaliações, o canal utilizado e as características do serviço público avaliado.
        </p>
      </Card>

      {/* 7. Para que serve */}
      <Card>
        <CardTitle icon={Target}>Para que o NPS serve no painel?</CardTitle>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {[
            { icon: TrendingUp, text: "Identificar serviços e canais com maior insatisfação." },
            { icon: Target, text: "Priorizar melhorias na experiência digital do cidadão." },
            { icon: LineChart, text: "Acompanhar a evolução dos resultados ao longo do tempo." },
            { icon: Award, text: "Reconhecer serviços com bom desempenho." },
            { icon: Users, text: "Apoiar decisões da gestão com base em dados." },
            {
              icon: ServerCog,
              text: "Subsidiar a Central de TI na análise de melhorias dos canais digitais.",
            },
          ].map((it, i) => (
            <li
              key={i}
              className="flex items-start gap-3 rounded-xl border border-border bg-background p-3"
            >
              <span
                className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10"
                style={{ color: "var(--primary)" }}
              >
                <it.icon className="h-4 w-4" />
              </span>
              <span className="text-sm text-foreground/85">{it.text}</span>
            </li>
          ))}
        </ul>
      </Card>

      {/* Modal */}
      {open && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-xl rounded-2xl bg-card p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <h3 className="font-display text-xl font-bold text-primary-dark">
                Resumo rápido do NPS
              </h3>
              <button
                onClick={() => setOpen(false)}
                className="rounded-lg p-1 hover:bg-secondary"
                aria-label="Fechar"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 text-sm text-foreground/85">
              <p>
                O NPS é calculado pela diferença entre o percentual de avaliações positivas e o
                percentual de avaliações negativas.
              </p>
              <ul className="ml-4 list-disc space-y-1">
                <li>
                  <strong>Notas 0 a 6:</strong> Detratores — Pontos de Melhoria.
                </li>
                <li>
                  <strong>Notas 7 e 8:</strong> Neutras.
                </li>
                <li>
                  <strong>Notas 9 e 10:</strong> Promotores — Pontos de Destaque.
                </li>
              </ul>
              <div className="rounded-lg bg-primary px-4 py-2 text-center font-display font-bold text-primary-foreground">
                NPS = % Promotores − % Detratores
              </div>
              <p className="font-semibold">Zonas de classificação (NPS Geral):</p>
              <ul className="ml-4 list-disc space-y-1">
                <li>Em Aperfeiçoamento: até 49,99.</li>
                <li>Qualidade: de 50 a 74,99.</li>
                <li>Excelência: de 75 a 100.</li>
              </ul>
            </div>
            <div className="mt-5 flex justify-end">
              <button
                onClick={() => setOpen(false)}
                className="rounded-lg bg-gold px-4 py-2 text-sm font-semibold text-gold-foreground hover:opacity-90"
              >
                Entendi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
