import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { maskCpfDisplay } from "@/lib/expresso/mask-pii";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Check,
  X,
  Clock,
  Shield,
  Loader2,
  RefreshCw,
  Search,
  Send,
  Mail,
} from "lucide-react";
import { useAuth, type AppRole } from "@/lib/auth-context";
import { supabase } from "@/integrations/supabase/client";
import { Section, PageHeader } from "@/components/expresso/Section";
import { approveAccessRequest, resendAccessLink } from "@/lib/admin-access.functions";
import { PreauthorizedUsersPanel } from "@/components/expresso/PreauthorizedUsersPanel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/admin/solicitacoes")({
  head: () => ({
    meta: [
      { title: "Gestão de Acessos · Painel EXPRESSO" },
      {
        name: "description",
        content:
          "Área administrativa para gerenciar solicitações e usuários pré-autorizados dos Comentários do Cidadão.",
      },
      { property: "og:title", content: "Gestão de Acessos · Painel EXPRESSO" },
      {
        property: "og:description",
        content: "Gestão administrativa de acessos aos Comentários do Cidadão.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminPage,
});

type AccessRequest = {
  id: string;
  nome_completo: string;
  cpf: string;
  email_institucional: string;
  orgao: string;
  unidade: string;
  cargo: string;
  telefone: string | null;
  justificativa: string;
  perfil_solicitado: string;
  status: string;
  granted_role: AppRole | null;
  access_expires_at: string | null;
  reviewed_at: string | null;
  review_notes: string | null;
  created_at: string;
};

const ROLES: { value: AppRole; label: string }[] = [
  { value: "admin_gasp", label: "Administrador GASP/SEAD" },
  { value: "gestor", label: "Gestor" },
  { value: "analista", label: "Analista" },
  { value: "consulta", label: "Consulta" },
];

const STATUS_FILTERS = ["pendente", "aprovado", "negado", "revogado", "complementar"] as const;
type StatusFilter = (typeof STATUS_FILTERS)[number] | "todos";

function AdminPage() {
  const { user, isAdmin, loading } = useAuth();
  const nav = useNavigate();
  const [items, setItems] = useState<AccessRequest[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [statusF, setStatusF] = useState<StatusFilter>("pendente");
  const [q, setQ] = useState("");

  useEffect(() => {
    if (!loading && (!user || !isAdmin)) nav({ to: "/" });
  }, [loading, user, isAdmin, nav]);

  const load = async () => {
    setBusy(true);
    setErr(null);
    const { data, error } = await supabase
      .from("access_requests")
      .select("*")
      .order("created_at", { ascending: false });
    setBusy(false);
    if (error) {
      console.error(
        "[admin.solicitacoes] tabela=access_requests, user=",
        user?.email,
        "isAdmin=",
        isAdmin,
        "erro=",
        error,
      );
      setErr(
        "Não foi possível carregar as solicitações. Verifique se o usuário possui perfil de Administrador GASP/SEAD.",
      );
      return;
    }
    setItems((data as AccessRequest[]) ?? []);
  };

  useEffect(() => {
    if (isAdmin) load();
  }, [isAdmin]);

  const filtered = useMemo(() => {
    return items
      .filter((r) => statusF === "todos" || r.status === statusF)
      .filter(
        (r) =>
          !q ||
          (r.nome_completo + " " + r.email_institucional + " " + r.orgao + " " + r.unidade)
            .toLowerCase()
            .includes(q.toLowerCase()),
      );
  }, [items, statusF, q]);

  if (loading || !user) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
        Verificando acesso…
      </div>
    );
  }
  if (!isAdmin) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3">
        <PageHeader
          title="Solicitações de Acesso"
          description="Painel restrito ao Administrador GASP/SEAD para aprovar, negar e revogar acessos à área de Comentários do Cidadão."
        />
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-lg border border-input bg-background px-3 py-1.5 text-xs text-foreground hover:bg-secondary"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Voltar ao painel
        </Link>
      </div>

      <Tabs defaultValue="requests" className="space-y-4">
        <TabsList aria-label="Gestão de acessos">
          <TabsTrigger value="requests">Solicitações de Acesso</TabsTrigger>
          <TabsTrigger value="preauthorized">Usuários Pré-Autorizados</TabsTrigger>
        </TabsList>

        <TabsContent value="requests" className="space-y-6">
          <Section title="Filtros">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Nome, e-mail, órgão…"
                  className="w-64 rounded-lg border border-input bg-background py-1.5 pl-8 pr-3 text-sm"
                />
              </div>
              <select
                value={statusF}
                onChange={(e) => setStatusF(e.target.value as StatusFilter)}
                className="rounded-lg border border-input bg-background px-3 py-1.5 text-sm"
              >
                <option value="todos">Todos os status</option>
                {STATUS_FILTERS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <button
                onClick={load}
                className="inline-flex items-center gap-1.5 rounded-lg border border-input bg-background px-3 py-1.5 text-xs text-foreground hover:bg-secondary"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${busy ? "animate-spin" : ""}`} /> Atualizar
              </button>
              <span className="ml-auto text-xs text-muted-foreground">
                {filtered.length} de {items.length}
              </span>
            </div>
            {err && <p className="mt-2 text-xs text-destructive">{err}</p>}
          </Section>

          <Section title="Solicitações">
            <div className="space-y-3">
              {filtered.map((r) => (
                <RequestCard key={r.id} req={r} onChanged={load} />
              ))}
              {!filtered.length && (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  {busy ? "Carregando…" : "Nenhuma solicitação com esses filtros."}
                </p>
              )}
            </div>
          </Section>
        </TabsContent>
        <TabsContent value="preauthorized">
          <Section
            title="Usuários Pré-Autorizados"
            subtitle="Acesso automático conforme o perfil atribuído a cada usuário."
          >
            <PreauthorizedUsersPanel />
          </Section>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function RequestCard({ req, onChanged }: { req: AccessRequest; onChanged: () => void }) {
  const [role, setRole] = useState<AppRole>(req.granted_role ?? "consulta");
  const [expires, setExpires] = useState<string>(
    req.access_expires_at ? req.access_expires_at.slice(0, 10) : "",
  );
  const [notes, setNotes] = useState<string>(req.review_notes ?? "");
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [link, setLink] = useState<string | null>(null);

  const approveFn = useServerFn(approveAccessRequest);
  const resendFn = useServerFn(resendAccessLink);

  const findUserId = async (): Promise<string | null> => {
    const { data } = await supabase
      .from("profiles")
      .select("id")
      .eq("email", req.email_institucional)
      .maybeSingle();
    return (data?.id as string) ?? null;
  };

  const expiresIso = () => (expires ? new Date(expires + "T23:59:59").toISOString() : null);

  const approve = async () => {
    setBusy("aprovado");
    setErr(null);
    setInfo(null);
    setLink(null);
    try {
      const res = await approveFn({
        data: { requestId: req.id, role, expiresAt: expiresIso(), notes: notes || null },
      });
      setInfo(res.message);
      if (res.actionLink) setLink(res.actionLink);
      onChanged();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const resend = async () => {
    setBusy("resend");
    setErr(null);
    setInfo(null);
    setLink(null);
    try {
      const res = await resendFn({ data: { email: req.email_institucional } });
      setInfo(res.message);
      if (res.actionLink) setLink(res.actionLink);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const setLocalStatus = async (status: string, opts?: { revoke?: boolean }) => {
    setBusy(status);
    setErr(null);
    setInfo(null);
    try {
      const patch = { status, review_notes: notes || null, reviewed_at: new Date().toISOString() };
      const { error } = await supabase.from("access_requests").update(patch).eq("id", req.id);
      if (error) throw error;
      if (opts?.revoke) {
        const uid = await findUserId();
        if (uid) {
          await supabase.from("profiles").update({ comments_access: false }).eq("id", uid);
          await supabase.from("user_roles").delete().eq("user_id", uid);
        }
      }
      onChanged();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const statusBadge =
    {
      pendente: "bg-warning/15 text-warning",
      aprovado: "bg-success/15 text-success",
      negado: "bg-destructive/15 text-destructive",
      revogado: "bg-destructive/15 text-destructive",
      complementar: "bg-gold/20 text-gold-foreground",
    }[req.status] ?? "bg-secondary text-muted-foreground";

  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
        <span className={`rounded-full px-2 py-0.5 font-semibold ${statusBadge}`}>
          {req.status}
        </span>
        {req.granted_role && (
          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-primary-dark">
            {ROLES.find((r) => r.value === req.granted_role)?.label ?? req.granted_role}
          </span>
        )}
        {req.access_expires_at && (
          <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-muted-foreground">
            <Clock className="h-3 w-3" /> até{" "}
            {new Date(req.access_expires_at).toLocaleDateString("pt-BR")}
          </span>
        )}
        <span className="ml-auto text-muted-foreground">
          Solicitada em {new Date(req.created_at).toLocaleString("pt-BR")}
        </span>
      </div>

      <div className="grid gap-2 text-sm sm:grid-cols-2">
        <div>
          <span className="text-muted-foreground">Nome:</span> <strong>{req.nome_completo}</strong>
        </div>
        <div>
          <span className="text-muted-foreground">E-mail:</span> {req.email_institucional}
        </div>
        <div>
          <span className="text-muted-foreground">Órgão:</span> {req.orgao}
        </div>
        <div>
          <span className="text-muted-foreground">Unidade:</span> {req.unidade}
        </div>
        <div>
          <span className="text-muted-foreground">Cargo:</span> {req.cargo}
        </div>
        <div>
          <span className="text-muted-foreground">CPF:</span> {maskCpfDisplay(req.cpf)}
        </div>
        {req.telefone && (
          <div>
            <span className="text-muted-foreground">Telefone:</span> {req.telefone}
          </div>
        )}
        <div>
          <span className="text-muted-foreground">Perfil solicitado:</span> {req.perfil_solicitado}
        </div>
      </div>

      <p className="mt-2 rounded bg-secondary/30 p-2 text-xs text-foreground">
        <strong>Justificativa: </strong>
        {req.justificativa}
      </p>

      <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_2fr]">
        <label className="text-xs">
          <span className="mb-1 block font-medium text-muted-foreground">Perfil a conceder</span>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as AppRole)}
            className="w-full rounded-lg border border-input bg-background px-2 py-1.5 text-sm"
          >
            {ROLES.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs">
          <span className="mb-1 block font-medium text-muted-foreground">Validade (opcional)</span>
          <input
            type="date"
            value={expires}
            onChange={(e) => setExpires(e.target.value)}
            className="w-full rounded-lg border border-input bg-background px-2 py-1.5 text-sm"
          />
        </label>
        <label className="text-xs">
          <span className="mb-1 block font-medium text-muted-foreground">Observações / motivo</span>
          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Opcional"
            className="w-full rounded-lg border border-input bg-background px-2 py-1.5 text-sm"
          />
        </label>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          disabled={!!busy}
          onClick={approve}
          className="inline-flex items-center gap-1.5 rounded-lg bg-success px-3 py-1.5 text-xs font-medium text-success-foreground disabled:opacity-60"
        >
          {busy === "aprovado" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Send className="h-3.5 w-3.5" />
          )}{" "}
          Aprovar e enviar convite
        </button>
        <button
          disabled={!!busy}
          onClick={() => setLocalStatus("negado")}
          className="inline-flex items-center gap-1.5 rounded-lg bg-destructive px-3 py-1.5 text-xs font-medium text-destructive-foreground disabled:opacity-60"
        >
          <X className="h-3.5 w-3.5" /> Negar
        </button>
        <button
          disabled={!!busy}
          onClick={() => setLocalStatus("complementar")}
          className="inline-flex items-center gap-1.5 rounded-lg border border-input bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-secondary disabled:opacity-60"
        >
          Solicitar complementação
        </button>
        {req.status === "aprovado" && (
          <>
            <button
              disabled={!!busy}
              onClick={resend}
              className="inline-flex items-center gap-1.5 rounded-lg border border-input bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-secondary disabled:opacity-60"
            >
              {busy === "resend" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Mail className="h-3.5 w-3.5" />
              )}{" "}
              Reenviar link de acesso
            </button>
            <button
              disabled={!!busy}
              onClick={() => setLocalStatus("revogado", { revoke: true })}
              className="inline-flex items-center gap-1.5 rounded-lg border border-destructive/40 bg-background px-3 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/10 disabled:opacity-60"
            >
              <Shield className="h-3.5 w-3.5" /> Revogar acesso
            </button>
          </>
        )}
        <button
          disabled={!!busy}
          onClick={() => {
            setBusy("check");
            findUserId().then((uid) => {
              setBusy(null);
              setInfo(
                uid
                  ? "Usuário existe na autenticação."
                  : "Usuário aprovado, mas ainda não criado na autenticação.",
              );
            });
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-input bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-secondary disabled:opacity-60"
        >
          {busy === "check" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Check className="h-3.5 w-3.5" />
          )}{" "}
          Verificar autenticação
        </button>
      </div>

      {info && <p className="mt-2 rounded bg-success/10 p-2 text-xs text-success">{info}</p>}
      {link && (
        <div className="mt-2 rounded border border-input bg-background p-2 text-xs">
          <p className="mb-1 font-medium text-muted-foreground">
            Link de acesso (envie ao usuário se o e-mail não chegar):
          </p>
          <code className="block break-all rounded bg-secondary/40 p-2 text-[11px]">{link}</code>
        </div>
      )}
      {err && <p className="mt-2 text-xs text-destructive">{err}</p>}
    </div>
  );
}
