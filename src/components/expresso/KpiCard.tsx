import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import type { ReactNode } from "react";
import { fmtDec } from "@/lib/expresso/format";

/**
 * Variação em relação ao período anterior.
 * unit: "pts" = pontos de NPS · "pp" = pontos percentuais · "%" = variação relativa.
 */
export interface DeltaInfo {
  value: number;
  unit: "pts" | "pp" | "%";
  /** false quando subir é ruim (ex.: detratores). Padrão: true. */
  higherIsBetter?: boolean;
}

type Tone = "default" | "primary" | "gold" | "success" | "danger" | "warning";

interface KpiCardProps {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: LucideIcon;
  /**
   * primary = único cartão de destaque (degradê verde) · gold = acento institucional ·
   * success / warning / danger = estado (bom / atenção / problema) · default = neutro.
   */
  tone?: Tone;
  /** number = métrica · title = nome curto (canal) · text = texto longo (critério/serviço), 3 linhas no máximo. */
  valueKind?: "number" | "title" | "text";
  delta?: DeltaInfo | null;
  deltaLabel?: string;
  className?: string;
}

// Cor de acento (faixa lateral e chip do ícone). A cor só comunica estado, nunca decoração.
const ACCENT: Record<Exclude<Tone, "primary">, { bar: string; chip: string }> = {
  default: { bar: "bg-primary", chip: "bg-primary/10 text-primary-dark" },
  gold: { bar: "bg-gold", chip: "bg-gold/25 text-gold-foreground" },
  success: { bar: "bg-success", chip: "bg-success/15 text-success-strong" },
  warning: { bar: "bg-warning", chip: "bg-warning/25 text-warning-strong" },
  danger: { bar: "bg-destructive", chip: "bg-destructive/12 text-danger-strong" },
};

export function DeltaChip({
  delta,
  label = "vs. mês anterior",
  onDark = false,
}: {
  delta: DeltaInfo;
  label?: string;
  onDark?: boolean;
}) {
  const v = delta.value;
  const flat = !isFinite(v) || Math.abs(v) < 0.005;
  const good = (delta.higherIsBetter ?? true) ? v > 0 : v < 0;
  const Icon = flat ? Minus : v > 0 ? ArrowUpRight : ArrowDownRight;
  const color = flat
    ? onDark
      ? "text-primary-foreground/80"
      : "text-muted-foreground"
    : good
      ? onDark
        ? "text-white"
        : "text-success-strong"
      : onDark
        ? "text-gold"
        : "text-danger-strong";
  const unit = delta.unit === "%" ? "%" : delta.unit === "pp" ? " p.p." : " pts";
  const text = flat
    ? "estável"
    : `${v > 0 ? "+" : "-"}${fmtDec(Math.abs(v), delta.unit === "%" ? 1 : 2)}${unit}`;
  return (
    <span className={cn("inline-flex items-center gap-1 text-xs font-semibold tabular", color)}>
      <Icon className="h-3.5 w-3.5" aria-hidden />
      {text}
      <span
        className={cn(
          "font-normal",
          onDark ? "text-primary-foreground/70" : "text-muted-foreground",
        )}
      >
        {label}
      </span>
    </span>
  );
}

export function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "default",
  valueKind = "number",
  delta,
  deltaLabel,
  className,
}: KpiCardProps) {
  const hero = tone === "primary";
  const accent = hero ? null : ACCENT[tone];
  return (
    <div
      className={cn(
        "relative flex h-full min-h-[150px] flex-col overflow-hidden rounded-2xl border p-5 shadow-sm transition hover:shadow-md",
        hero
          ? "border-primary-dark bg-grad-primary text-primary-foreground"
          : "border-border-strong bg-card text-card-foreground",
        className,
      )}
    >
      {accent && <span aria-hidden className={cn("absolute inset-y-0 left-0 w-1.5", accent.bar)} />}
      <div className="flex items-start justify-between gap-3">
        <div
          className={cn(
            "line-clamp-2 text-xs font-semibold uppercase tracking-wide",
            hero ? "text-primary-foreground/90" : "text-muted-foreground",
          )}
        >
          {label}
        </div>
        {Icon && (
          <div
            className={cn("shrink-0 rounded-xl p-2", hero ? "bg-white/20" : accent!.chip)}
            aria-hidden
          >
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>
      <div
        title={typeof value === "string" ? value : undefined}
        className={cn(
          "mt-3 font-display",
          valueKind === "text"
            ? "line-clamp-3 text-base font-semibold leading-snug"
            : valueKind === "title"
              ? "line-clamp-2 text-2xl font-bold leading-tight tracking-tight"
              : "tabular text-3xl font-bold leading-none tracking-tight",
        )}
      >
        {value}
      </div>
      {(hint || delta) && (
        <div className="mt-auto flex flex-col gap-1 pt-3">
          {hint && (
            <div
              className={cn(
                "text-xs",
                hero ? "text-primary-foreground/85" : "text-muted-foreground",
              )}
            >
              {hint}
            </div>
          )}
          {delta && <DeltaChip delta={delta} label={deltaLabel} onDark={hero} />}
        </div>
      )}
    </div>
  );
}
