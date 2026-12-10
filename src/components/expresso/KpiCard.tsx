import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface KpiCardProps {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: LucideIcon;
  tone?: "default" | "primary" | "gold" | "success" | "danger" | "warning";
  className?: string;
}

const TONES: Record<NonNullable<KpiCardProps["tone"]>, string> = {
  default: "bg-card text-card-foreground",
  primary: "bg-grad-primary text-primary-foreground",
  gold: "bg-grad-gold text-gold-foreground",
  success: "bg-success/10 text-foreground border-success/30",
  danger: "bg-destructive/10 text-foreground border-destructive/30",
  warning: "bg-warning/15 text-foreground border-warning/40",
};

export function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "default",
  className,
}: KpiCardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-border p-5 shadow-sm transition hover:shadow-md",
        TONES[tone],
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="text-xs font-medium uppercase tracking-wide opacity-80">{label}</div>
        {Icon && (
          <div className="rounded-xl bg-white/15 p-2 backdrop-blur-sm">
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>
      <div className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight">
        {value}
      </div>
      {hint && <div className="mt-1 text-xs opacity-80">{hint}</div>}
    </div>
  );
}
