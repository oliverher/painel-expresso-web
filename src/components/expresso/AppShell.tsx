import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Building2,
  Store,
  Globe,
  Lock,
  Smartphone,
  Boxes,
  AlertTriangle,
  Sparkles,
  MessageSquare,
  MessageCircle,
  GitCompare,
  Database,
  Loader2,
  AlertCircle,
  Calendar,
  FileText,
  BookOpen,
  HelpCircle,
  LogIn,
  LogOut,
  ShieldCheck,
  Users,
  BookMarked,
  Menu,
  Activity,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { useDataset } from "@/lib/expresso/store";
import { MonthProvider, useMonth, MONTH_OPTIONS, monthLabel } from "@/lib/expresso/month-context";
import { useAuth } from "@/lib/auth-context";
import { Expresso, withExpresso } from "./Brand";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import goiasLogo from "@/assets/goias-estado-white.png";

const NAV = [
  { to: "/capa", label: "Capa", icon: BookOpen },
  { to: "/", label: "Visão Geral", icon: LayoutDashboard },
  { to: "/metodologia", label: "Conheça a Metodologia", icon: BookMarked },
  { to: "/entenda-nps", label: "Entenda o NPS", icon: HelpCircle },
  { to: "/vapt-vupt", label: "EXPRESSO Loja Vapt Vupt", icon: Building2 },
  { to: "/balcao", label: "EXPRESSO Balcão", icon: Store },
  { to: "/web-nao-logado", label: "Portal EXPRESSO Web (não logado)", icon: Globe },
  { to: "/web-logado", label: "Portal EXPRESSO Web (logado)", icon: Lock },
  { to: "/app", label: "EXPRESSO App", icon: Smartphone },
  { to: "/whatsapp", label: "EXPRESSO WhatsApp", icon: MessageCircle },
  {
    to: "/monitoramento-whatsapp",
    label: "Monitoramento dos Serviços no Whatsapp",
    icon: Activity,
  },
  { to: "/servicos", label: "Serviços Avaliados", icon: Boxes },
  { to: "/melhorias", label: "Pontos de Melhoria", icon: AlertTriangle },
  { to: "/destaques", label: "Pontos de Destaque", icon: Sparkles },
  { to: "/comentarios", label: "Comentários", icon: MessageSquare },
  { to: "/comparativo", label: "Comparativo entre Canais", icon: GitCompare },
  { to: "/relatorios", label: "Relatórios", icon: FileText },
  { to: "/base", label: "Dados da Avaliação", icon: Database },
] as const;

export function AppShell() {
  return (
    <MonthProvider>
      <AppShellInner />
    </MonthProvider>
  );
}

type Mode = "latest" | "single" | "range" | "multi" | "all";

function MonthSelect() {
  const { setMonth } = useMonth();
  const { data } = useDataset();
  const [mode, setMode] = useState<Mode>("latest");
  const [single, setSingle] = useState<number | null>(null);
  const [from, setFrom] = useState<number | null>(null);
  const [to, setTo] = useState<number | null>(null);
  const [multi, setMulti] = useState<number[]>([]);
  const [multiOpen, setMultiOpen] = useState(false);
  const [multiQuery, setMultiQuery] = useState("");

  const availableMonths = useMemo(() => {
    const set = new Set<number>();
    for (const e of data?.evaluations ?? []) if (e.month) set.add(e.month);
    if (!set.size) for (const o of MONTH_OPTIONS) if (typeof o.value === "number") set.add(o.value);
    return Array.from(set).sort((a, b) => b - a);
  }, [data]);

  const latest = availableMonths[0] ?? null;

  // Sincroniza o filtro global com o modo + seleções locais
  useEffect(() => {
    if (mode === "latest") {
      if (latest != null) setMonth(latest);
    } else if (mode === "all") {
      setMonth("all");
    } else if (mode === "single") {
      const m = single ?? latest;
      if (m != null) setMonth(m);
    } else if (mode === "range") {
      if (from != null && to != null && from <= to) {
        setMonth({ kind: "range", from, to });
      }
    } else if (mode === "multi") {
      setMonth({ kind: "multi", months: multi });
    }
  }, [mode, latest, single, from, to, multi]); // eslint-disable-line react-hooks/exhaustive-deps

  const grouped = useMemo(() => {
    const map = new Map<number, number[]>();
    for (const m of availableMonths) {
      const y = Math.floor(m / 100);
      if (!map.has(y)) map.set(y, []);
      map.get(y)!.push(m);
    }
    return Array.from(map.entries()).sort((a, b) => b[0] - a[0]);
  }, [availableMonths]);

  const rangeInvalid = mode === "range" && from != null && to != null && from > to;
  const multiEmpty = mode === "multi" && multi.length === 0;

  const filteredMulti = useMemo(() => {
    const q = multiQuery.trim().toLowerCase();
    if (!q) return availableMonths;
    return availableMonths.filter(
      (m) => monthLabel(m).toLowerCase().includes(q) || String(m).includes(q),
    );
  }, [multiQuery, availableMonths]);

  const toggleMulti = (m: number) => {
    setMulti((cur) => (cur.includes(m) ? cur.filter((x) => x !== m) : [...cur, m]));
  };

  const baseField =
    "inline-flex items-center gap-2 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className={baseField}>
        <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
        <span className="font-medium text-muted-foreground">Tipo de período:</span>
        <select
          value={mode}
          onChange={(e) => setMode(e.target.value as Mode)}
          className="bg-transparent text-foreground outline-none"
        >
          <option value="latest">Mês mais recente</option>
          <option value="single">Mês específico</option>
          <option value="range">Intervalo de meses</option>
          <option value="multi">Meses selecionados</option>
          <option value="all">Todos os meses</option>
        </select>
      </label>

      {mode === "latest" && latest != null && (
        <span className={baseField}>
          <span className="font-medium text-muted-foreground">Mês carregado:</span>
          <strong className="text-foreground">{monthLabel(latest)}</strong>
        </span>
      )}

      {mode === "single" && (
        <label className={baseField}>
          <span className="font-medium text-muted-foreground">Mês de referência:</span>
          <select
            value={String(single ?? latest ?? "")}
            onChange={(e) => setSingle(Number(e.target.value))}
            className="bg-transparent text-foreground outline-none"
          >
            {grouped.map(([year, months]) => (
              <optgroup key={year} label={String(year)}>
                {months.map((m) => (
                  <option key={m} value={String(m)}>
                    {monthLabel(m)}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
      )}

      {mode === "range" && (
        <>
          <label className={baseField}>
            <span className="font-medium text-muted-foreground">Mês inicial:</span>
            <select
              value={String(from ?? "")}
              onChange={(e) => setFrom(Number(e.target.value))}
              className="bg-transparent text-foreground outline-none"
            >
              <option value="">—</option>
              {grouped.map(([year, months]) => (
                <optgroup key={year} label={String(year)}>
                  {months.map((m) => (
                    <option key={m} value={String(m)}>
                      {monthLabel(m)}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          <label className={baseField}>
            <span className="font-medium text-muted-foreground">Mês final:</span>
            <select
              value={String(to ?? "")}
              onChange={(e) => setTo(Number(e.target.value))}
              className="bg-transparent text-foreground outline-none"
            >
              <option value="">—</option>
              {grouped.map(([year, months]) => (
                <optgroup key={year} label={String(year)}>
                  {months.map((m) => (
                    <option key={m} value={String(m)}>
                      {monthLabel(m)}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          {rangeInvalid && (
            <span className="text-xs text-destructive">
              O mês inicial deve ser anterior ou igual ao mês final.
            </span>
          )}
        </>
      )}

      {mode === "multi" && (
        <div className="relative">
          <button
            type="button"
            onClick={() => setMultiOpen((v) => !v)}
            className={baseField + " cursor-pointer"}
          >
            <span className="font-medium text-muted-foreground">Selecionar meses:</span>
            <span className="text-foreground">
              {multi.length === 0
                ? "Nenhum"
                : multi.length <= 2
                  ? multi
                      .slice()
                      .sort((a, b) => b - a)
                      .map(monthLabel)
                      .join(", ")
                  : `${multi.length} meses`}
            </span>
          </button>
          {multiOpen && (
            <div className="absolute right-0 z-30 mt-1 w-72 rounded-lg border border-border bg-card p-2 shadow-lg">
              <input
                value={multiQuery}
                onChange={(e) => setMultiQuery(e.target.value)}
                placeholder="Buscar mês (ex.: maio, 2026)…"
                className="mb-2 w-full rounded border border-border bg-background px-2 py-1 text-xs outline-none"
              />
              <div className="max-h-64 overflow-y-auto">
                {grouped.map(([year, months]) => {
                  const visible = months.filter((m) => filteredMulti.includes(m));
                  if (!visible.length) return null;
                  return (
                    <div key={year} className="mb-1">
                      <div className="px-1 py-0.5 text-[10px] font-semibold uppercase text-muted-foreground">
                        {year}
                      </div>
                      {visible.map((m) => (
                        <label
                          key={m}
                          className="flex cursor-pointer items-center gap-2 rounded px-1 py-1 text-xs hover:bg-muted"
                        >
                          <input
                            type="checkbox"
                            checked={multi.includes(m)}
                            onChange={() => toggleMulti(m)}
                          />
                          <span>{monthLabel(m)}</span>
                        </label>
                      ))}
                    </div>
                  );
                })}
              </div>
              <div className="mt-2 flex justify-between">
                <button
                  type="button"
                  onClick={() => setMulti([])}
                  className="text-[11px] text-muted-foreground hover:text-foreground"
                >
                  Limpar
                </button>
                <button
                  type="button"
                  onClick={() => setMultiOpen(false)}
                  className="rounded bg-primary px-2 py-1 text-[11px] text-primary-foreground"
                >
                  Concluir
                </button>
              </div>
            </div>
          )}
          {multiEmpty && (
            <span className="ml-2 text-xs text-destructive">
              Selecione ao menos um mês para visualizar os dados.
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function AppShellInner() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { isLoading, error } = useDataset();
  const [menuOpen, setMenuOpen] = useState(false);
  // Fecha o menu do celular ao navegar
  useEffect(() => setMenuOpen(false), [path]);
  return (
    <div className="flex min-h-screen w-full bg-background">
      <aside className="sticky top-0 hidden h-screen w-72 shrink-0 flex-col bg-sidebar text-sidebar-foreground lg:flex">
        <div className="border-b border-sidebar-border px-6 py-5">
          <SidebarBrand />
        </div>
        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <NavList path={path} />
        </nav>
        <div className="border-t border-sidebar-border px-6 py-3 text-[10px] text-sidebar-foreground/60">
          Estado de Goiás · Programa <Expresso />
        </div>
      </aside>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent
          side="left"
          className="w-[85vw] max-w-72 border-sidebar-border bg-sidebar p-0 text-sidebar-foreground [&>button]:text-sidebar-foreground"
        >
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <div className="flex h-full flex-col">
            <div className="border-b border-sidebar-border px-5 py-4">
              <SidebarBrand />
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-3">
              <NavList path={path} />
            </nav>
          </div>
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="z-20 border-b lg:sticky lg:top-0 border-border bg-background/95 backdrop-blur">
          <div className="flex flex-col gap-2 px-3 py-3 sm:px-6 sm:py-4 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-foreground lg:hidden"
                aria-label="Abrir menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="font-display text-sm font-bold leading-tight text-primary-dark sm:text-lg">
                  Painel Executivo de Monitoramento das Avaliações no <Expresso />
                </h1>
                <p className="truncate text-[11px] text-muted-foreground sm:text-xs">
                  Programa <Expresso /> · Governo do Estado de Goiás
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <MonthSelect />
              <AuthBadge />
              {isLoading && (
                <span className="hidden md:inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Carregando base…
                </span>
              )}
              {error && (
                <span className="hidden md:inline-flex items-center gap-1.5 text-xs text-destructive">
                  <AlertCircle className="h-3.5 w-3.5" />
                  Falha ao carregar
                </span>
              )}
            </div>
          </div>
        </header>
        <main className="min-w-0 flex-1 px-3 py-4 sm:px-6 sm:py-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

/** Logo do Estado + marca do painel; leva à Visão Geral. */
function SidebarBrand() {
  return (
    <Link
      to="/"
      aria-label="Ir para a Visão Geral"
      title="Ir para a Visão Geral"
      className="group flex items-center gap-3 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-gold"
    >
      <img
        src={goiasLogo}
        alt="Estado de Goiás"
        className="h-11 w-auto shrink-0 transition-opacity group-hover:opacity-80"
      />
      <span aria-hidden className="h-9 w-px shrink-0 bg-sidebar-foreground/25" />
      <div className="min-w-0">
        <div className="font-display text-sm font-bold leading-tight">
          <Expresso />
        </div>
        <div className="text-[11px] leading-tight text-sidebar-foreground/70">Painel Executivo</div>
      </div>
    </Link>
  );
}

function NavList({ path }: { path: string }) {
  const { hasCommentsAccess, isAdmin } = useAuth();
  return (
    <>
      {NAV.map((item) => {
        const active = item.to === "/" ? path === "/" : path.startsWith(item.to);
        const Icon = item.icon;
        const locked = item.to === "/comentarios" && !hasCommentsAccess;
        return (
          <Link
            key={item.to}
            to={item.to}
            className={cn(
              "mb-0.5 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition",
              active
                ? "bg-gold text-gold-foreground font-semibold shadow"
                : "text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
            )}
            title={locked ? "Área restrita - LGPD" : undefined}
          >
            <Icon className="h-4 w-4" />
            <span className="flex-1 truncate">{withExpresso(item.label)}</span>
            {locked && <Lock className="h-3 w-3 opacity-70" />}
          </Link>
        );
      })}
      {isAdmin && (
        <Link
          to="/admin/solicitacoes"
          className={cn(
            "mt-2 flex items-center gap-3 rounded-lg border border-sidebar-border/40 px-3 py-2.5 text-sm transition",
            path.startsWith("/admin")
              ? "bg-gold text-gold-foreground font-semibold shadow"
              : "text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
          )}
        >
          <Users className="h-4 w-4" />
          <span className="flex-1 truncate">Solicitações de Acesso</span>
          <ShieldCheck className="h-3 w-3 opacity-70" />
        </Link>
      )}
    </>
  );
}

function AuthBadge() {
  const { user, hasCommentsAccess, signOut } = useAuth();
  if (!user) {
    return (
      <Link
        to="/auth"
        className="inline-flex items-center gap-1.5 rounded-lg border border-input bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-secondary"
      >
        <LogIn className="h-3.5 w-3.5" /> Entrar
      </Link>
    );
  }
  return (
    <div className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs">
      {hasCommentsAccess && (
        <ShieldCheck className="h-3.5 w-3.5 text-success" aria-label="Acesso aprovado" />
      )}
      <span className="max-w-[160px] truncate text-muted-foreground">{user.email}</span>
      <button
        onClick={() => signOut()}
        className="ml-1 text-muted-foreground hover:text-foreground"
        title="Sair"
      >
        <LogOut className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
