import { ZONE_LABEL, type NpsZone } from "@/lib/expresso/types";
import { cn } from "@/lib/utils";

// Texto em tom escuro (contraste >= 4,5:1) sobre fundo claro da própria cor.
const ZONE_CLASSES: Record<NpsZone, string> = {
  excelencia: "bg-success/15 text-success-strong border-success/50",
  qualidade: "bg-gold/25 text-gold-foreground border-gold/60",
  aperfeicoamento: "bg-warning/25 text-warning-strong border-warning/60",
  critica: "bg-destructive/12 text-danger-strong border-destructive/50",
};

export function ZoneBadge({
  zone,
  className,
  onDark = false,
}: {
  zone: NpsZone;
  className?: string;
  /** Use sobre o cartão de destaque (fundo verde escuro). */
  onDark?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        onDark ? "border-white/60 bg-white text-primary-dark" : ZONE_CLASSES[zone],
        className,
      )}
    >
      {ZONE_LABEL[zone]}
    </span>
  );
}

export function LowSampleBadge() {
  return (
    <span className="inline-flex items-center rounded-full border border-warning/60 bg-warning/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-warning-strong">
      Baixa amostra
    </span>
  );
}
