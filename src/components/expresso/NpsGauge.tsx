import type { NpsResult } from "@/lib/expresso/nps";
import { formatNps } from "@/lib/expresso/nps";
import type { NpsZone } from "@/lib/expresso/types";
import { fmtInt, fmtPct } from "@/lib/expresso/format";
import { cn } from "@/lib/utils";
import { ZoneBadge, LowSampleBadge } from "./ZoneBadge";
import { DeltaChip, type DeltaInfo } from "./KpiCard";

// Cor da barra conforme faixa de classificação visível no painel:
// NPS >= 75 -> Excelência (verde forte); >= 50 -> Qualidade (verde claro);
// < 50 (inclui valores negativos) -> Aperfeiçoamento (amarelo).
function displayZoneOf(nps: number): NpsZone {
  if (nps >= 75) return "excelencia";
  if (nps >= 50) return "qualidade";
  return "aperfeicoamento";
}

const BAR_BG: Record<NpsZone, string> = {
  excelencia: "var(--success)",
  qualidade: "color-mix(in oklab, var(--success) 55%, var(--gold))",
  aperfeicoamento: "var(--warning)",
  critica: "var(--warning)",
};

export function NpsGauge({
  nps,
  label = "NPS",
  delta,
  className,
}: {
  nps: NpsResult;
  label?: string;
  delta?: DeltaInfo | null;
  className?: string;
}) {
  const displayZone = displayZoneOf(nps.nps);
  // map -100..100 to 0..100 width
  const pct = Math.max(0, Math.min(100, (nps.nps + 100) / 2));
  return (
    <div
      className={cn(
        "flex h-full min-h-[150px] flex-col rounded-2xl border border-border-strong bg-card p-5 shadow-sm",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {label}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {nps.lowSample && <LowSampleBadge />}
          <ZoneBadge zone={displayZone} />
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-end gap-x-3 gap-y-1">
        <div className="tabular font-display text-4xl font-bold leading-none tracking-tight">
          {formatNps(nps.nps)}
        </div>
        <div className="pb-0.5 text-xs text-muted-foreground tabular">
          {fmtInt(nps.total)} avaliações
        </div>
        {delta && <DeltaChip delta={delta} />}
      </div>
      <div className="relative mt-4 h-2.5 w-full overflow-hidden rounded-full bg-secondary ring-1 ring-border">
        <div
          className="absolute inset-y-0 left-0 rounded-full transition-all"
          style={{ width: `${pct}%`, background: BAR_BG[displayZone] }}
        />
        <div className="absolute inset-y-0 left-1/2 w-px bg-foreground/40" />
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-muted-foreground">
        <span>-100</span>
        <span>0</span>
        <span>+100</span>
      </div>
      <div className="mt-auto grid grid-cols-3 gap-2 pt-3 text-center text-[11px]">
        <div className="rounded-md border border-destructive/30 bg-destructive/10 p-1.5">
          <div className="tabular font-semibold text-danger-strong">{fmtPct(nps.detractorPct)}</div>
          <div className="text-muted-foreground">Detratores</div>
        </div>
        <div className="rounded-md border border-warning/40 bg-warning/15 p-1.5">
          <div className="tabular font-semibold text-warning-strong">{fmtPct(nps.neutralPct)}</div>
          <div className="text-muted-foreground">Neutros</div>
        </div>
        <div className="rounded-md border border-success/40 bg-success/10 p-1.5">
          <div className="tabular font-semibold text-success-strong">{fmtPct(nps.promoterPct)}</div>
          <div className="text-muted-foreground">Promotores</div>
        </div>
      </div>
    </div>
  );
}
