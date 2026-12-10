import { useEffect, useState, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { withExpresso } from "./Brand";
import { Skeleton } from "@/components/ui/skeleton";

export function Section({
  title,
  subtitle,
  action,
  children,
  className,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn("rounded-2xl border border-border-strong bg-card p-5 shadow-sm", className)}
    >
      <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-bold text-primary-dark">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

export function PageHeader({
  title,
  description,
}: {
  title: ReactNode;
  description?: ReactNode;
  source?: string;
}) {
  return (
    <div className="mb-6">
      <h2 className="font-display text-2xl font-bold tracking-tight text-primary-dark">
        {withExpresso(title)}
      </h2>
      {description && (
        <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{withExpresso(description)}</p>
      )}
    </div>
  );
}

const LOADING_MESSAGES = [
  "Carregando dados das avaliações…",
  "Consolidando informações dos canais do EXPRESSO…",
  "Preparando indicadores e métricas…",
  "Organizando os resultados do período selecionado…",
  "Calculando NPS e rankings…",
  "Atualizando a visão executiva do painel…",
  "Finalizando o carregamento da base…",
];

export function LoadingState() {
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setIdx((i) => (i + 1) % LOADING_MESSAGES.length), 2500);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="space-y-6" aria-busy="true" aria-live="polite">
      <div className="flex items-center gap-3 rounded-2xl border border-border-strong bg-card p-5 shadow-sm">
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
        <div className="flex-1">
          <p className="text-sm font-medium text-foreground transition-opacity duration-500">
            {LOADING_MESSAGES[idx]}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Aguarde — a base do EXPRESSO está sendo preparada para visualização.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-36 rounded-2xl" />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-56 rounded-2xl" />
        ))}
      </div>

      <Skeleton className="h-64 rounded-2xl" />
    </div>
  );
}
