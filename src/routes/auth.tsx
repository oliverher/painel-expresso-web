import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2, LogIn, UserPlus, ArrowLeft, MailCheck, ShieldCheck } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { SolicitarAcessoDialog } from "@/components/expresso/SolicitarAcessoDialog";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Acesso aos Comentários · Painel EXPRESSO" },
      {
        name: "description",
        content:
          "Acesso institucional à área restrita de Comentários do Cidadão do Painel EXPRESSO.",
      },
      { property: "og:title", content: "Acesso aos Comentários · Painel EXPRESSO" },
      {
        property: "og:description",
        content: "Acesso institucional aos Comentários do Cidadão do Painel EXPRESSO.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { signIn, signUp, user, hasCommentsAccess, loading } = useAuth();
  const nav = useNavigate();
  const [mode, setMode] = useState<"access" | "signin" | "signup">("access");
  const [email, setEmail] = useState("");
  const [pwd, setPwd] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  const [requestOpen, setRequestOpen] = useState(false);

  useEffect(() => {
    if (!loading && user && hasCommentsAccess) {
      nav({ to: "/comentarios" });
    }
  }, [loading, user, hasCommentsAccess, nav]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setInfo(null);
    setBusy(true);
    const fn = mode === "signin" ? signIn : signUp;
    const { error } = await fn(email, pwd);
    setBusy(false);
    if (error) {
      if (mode === "signin" && /invalid login credentials/i.test(error)) {
        setErr(
          "E-mail ou senha inválidos. Se seu acesso foi aprovado mas você ainda não definiu sua senha, verifique seu e-mail institucional ou solicite à equipe GASP/SEAD o reenvio do link de acesso.",
        );
      } else {
        setErr(error);
      }
      return;
    }
    if (mode === "signup")
      setInfo(
        "Cadastro realizado. Aguarde a aprovação do acesso aos comentários pela equipe GASP/SEAD.",
      );
  };

  const sendAccessLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setInfo(null);
    setBusy(true);
    const normalizedEmail = email.trim().toLowerCase();
    const { data: eligible, error: checkError } = await supabase.rpc(
      "is_email_preauthorized_for_comments",
      { _email: normalizedEmail },
    );
    if (checkError || eligible !== true) {
      setBusy(false);
      setErr(
        "Este e-mail não está ativo na lista de usuários pré-autorizados. Solicite acesso para análise da equipe GASP/SEAD.",
      );
      return;
    }
    const { error: sendError } = await supabase.auth.signInWithOtp({
      email: normalizedEmail,
      options: { emailRedirectTo: `${window.location.origin}/auth`, shouldCreateUser: true },
    });
    setBusy(false);
    if (sendError) {
      setErr(
        "Não foi possível enviar o link de confirmação. Aguarde alguns instantes e tente novamente.",
      );
      return;
    }
    setInfo(
      "Enviamos um link temporário para o seu e-mail institucional. Abra a mensagem neste dispositivo para confirmar sua identidade e acessar os Comentários.",
    );
  };

  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-sm">
        <Link
          to="/"
          className="mb-4 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3 w-3" /> Voltar ao painel
        </Link>

        <h1 className="font-display text-xl font-bold text-primary-dark">
          {mode === "access"
            ? "Já possuo acesso"
            : mode === "signin"
              ? "Entrar com senha"
              : "Cadastro de usuário"}
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">
          Painel Executivo do EXPRESSO · Área restrita conforme LGPD.
        </p>

        {mode === "access" ? (
          <form onSubmit={sendAccessLink} className="mt-5 space-y-3">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">
                E-mail institucional pré-autorizado
              </span>
              <input
                required
                type="email"
                maxLength={254}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/30"
              />
            </label>
            {err && <p className="text-xs text-destructive">{err}</p>}
            {info && <p className="rounded bg-success/10 p-3 text-xs text-success">{info}</p>}
            <Button type="submit" disabled={busy} className="w-full">
              {busy ? <Loader2 className="animate-spin" /> : <MailCheck />} Enviar link de
              confirmação
            </Button>
            {err && (
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => setRequestOpen(true)}
              >
                <ShieldCheck /> Solicitar acesso
              </Button>
            )}
          </form>
        ) : (
          <form onSubmit={submit} className="mt-5 space-y-3">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">
                E-mail institucional
              </span>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/30"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">Senha</span>
              <input
                required
                type="password"
                value={pwd}
                onChange={(e) => setPwd(e.target.value)}
                minLength={8}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/30"
              />
            </label>

            {err && <p className="text-xs text-destructive">{err}</p>}
            {info && <p className="rounded bg-secondary/40 p-2 text-xs text-foreground">{info}</p>}

            <Button type="submit" disabled={busy} className="w-full">
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === "signin" ? (
                <>
                  <LogIn className="h-4 w-4" /> Entrar
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" /> Cadastrar
                </>
              )}
            </Button>
          </form>
        )}

        <div className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
          {mode !== "access" && (
            <button
              onClick={() => {
                setMode("access");
                setErr(null);
                setInfo(null);
              }}
              className="underline hover:text-foreground"
            >
              Já possuo acesso
            </button>
          )}
          {mode !== "signin" && (
            <button
              onClick={() => {
                setMode("signin");
                setErr(null);
                setInfo(null);
              }}
              className="underline hover:text-foreground"
            >
              Entrar com senha
            </button>
          )}
          {mode !== "signup" && (
            <button
              onClick={() => {
                setMode("signup");
                setErr(null);
                setInfo(null);
              }}
              className="underline hover:text-foreground"
            >
              Criar cadastro
            </button>
          )}
        </div>

        <p className="mt-5 rounded-lg bg-warning/10 p-3 text-[11px] text-foreground">
          Usuários pré-autorizados recebem acesso após confirmar e entrar com o e-mail institucional
          cadastrado. Para os demais usuários, a liberação depende da aprovação da equipe GASP/SEAD,
          em observância à LGPD.
        </p>
      </div>
      <SolicitarAcessoDialog open={requestOpen} onClose={() => setRequestOpen(false)} />
    </div>
  );
}
