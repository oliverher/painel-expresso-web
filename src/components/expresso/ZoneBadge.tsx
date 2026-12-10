import { ZONE_LABEL, type NpsZone } from "@/lib/expresso/types";
import { cn } from "@/lib/utils";

const ZONE_CLASSES: Record<NpsZone, string> = {
  excelencia: "bg-success/15 text-success border-success/30",
  qualidade: "bg-gold/20 text-gold-foreground border-gold/40",
  aperfeicoamento: "bg-warning/20 text-warning border-warning/40",
  critica: "bg-destructive/15 text-destructive border-destructive/30",
};

export function ZoneBadge({ zone, className }: { zone: NpsZone; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        ZONE_CLASSES[zone],
        className,
      )}
    >
      {ZONE_LABEL[zone]}
    </span>
  );
}

export function LowSampleBadge() {
  return (
    <span className="inline-flex items-center rounded-full border border-warning/40 bg-warning/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-warning">
      Baixa amostra
    </span>
  );
}
