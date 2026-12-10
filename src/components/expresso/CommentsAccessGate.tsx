import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Lock, ShieldCheck, LogIn } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { SolicitarAcessoDialog } from "./SolicitarAcessoDialog";
import { Section, PageHeader } from "./Section";
import { Button } from "@/components/ui/button";

export function CommentsAccessGate({ children }: { children: ReactNode }) {
  const { hasCommentsAccess, loading, user } = useAuth();
  const [open, setOpen] = useState(false);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
        Verificando acesso…
      </div>
    );
  }

  if (hasCommentsAccess) {
    return <>{children}</>;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Comentários do Cidadão"
        description="Área de acesso restrito em observância à LGPD."
      />

      <Section title="Acesso restrito">
        <div className="flex flex-col items-center gap-4 py-6 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-warning/15 text-warning">
            <Lock className="h-7 w-7" />
          </div>
          <p className="max-w-2xl text-sm text-foreground">
            Esta área contém comentários textuais registrados pelos cidadãos na avaliação dos
            serviços públicos do EXPRESSO. O acesso é restrito a usuários autorizados, em razão da
            possibilidade de existência de dados pessoais ou informações individualizadas, nos
            termos da Lei Geral de Proteção de Dados Pessoais — LGPD.
          </p>

          {user && !hasCommentsAccess && (
            <p className="rounded-lg bg-secondary/40 px-3 py-2 text-xs text-muted-foreground">
              Você está autenticado como <strong>{user.email}</strong>, mas seu acesso aos
              comentários ainda não foi aprovado ou expirou. Caso já tenha sido aprovado, solicite à
              equipe GASP/SEAD o reenvio do link de acesso.
            </p>
          )}

          <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
            <Link
              to="/auth"
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm hover:opacity-90"
            >
              <LogIn className="h-4 w-4" /> Já possuo acesso
            </Link>
            <Button variant="outline" onClick={() => setOpen(true)}>
              <ShieldCheck className="h-4 w-4" /> Solicitar acesso
            </Button>
          </div>

          <p className="mt-2 max-w-2xl text-[11px] text-muted-foreground">
            Os indicadores consolidados permanecem públicos; apenas os comentários textuais exigem
            autorização por conterem informações individualizadas.
          </p>
        </div>
      </Section>

      <SolicitarAcessoDialog open={open} onClose={() => setOpen(false)} />
    </div>
  );
}
