import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { X, CheckCircle2, Loader2 } from "lucide-react";

const PERFIS = [
  "Administrador GASP/SEAD",
  "Gestor Institucional Autorizado",
  "Consulta Técnica Restrita",
];

export function SolicitarAcessoDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [form, setForm] = useState({
    nome_completo: "",
    cpf: "",
    email_institucional: "",
    orgao: "",
    unidade: "",
    cargo: "",
    telefone: "",
    justificativa: "",
    perfil_solicitado: PERFIS[1],
  });
  const [declaracao, setDeclaracao] = useState(false);
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  if (!open) return null;

  const upd =
    (k: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    if (!declaracao) {
      setErr("É necessário aceitar a declaração de ciência e responsabilidade.");
      return;
    }
    setSending(true);
    const { error } = await supabase.from("access_requests").insert({
      ...form,
      telefone: form.telefone || null,
      declaracao_lgpd: true,
      status: "pendente",
    });
    setSending(false);
    if (error) {
      setErr(
        error.message.includes("E-mail pré-autorizado")
          ? "Este e-mail já possui acesso pré-autorizado. Entre no sistema usando o mesmo e-mail institucional."
          : error.message,
      );
      return;
    }
    setOk(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-card p-6 shadow-xl">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-md p-1 text-muted-foreground hover:bg-muted"
        >
          <X className="h-4 w-4" />
        </button>

        {ok ? (
          <div className="py-8 text-center">
            <CheckCircle2 className="mx-auto mb-3 h-12 w-12 text-success" />
            <h3 className="font-display text-lg font-bold text-primary-dark">
              Solicitação registrada
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
              Sua solicitação foi registrada e será analisada pela equipe responsável. O acesso
              somente será liberado após validação e autorização.
            </p>
            <button
              onClick={onClose}
              className="mt-6 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
            >
              Fechar
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div>
              <h3 className="font-display text-lg font-bold text-primary-dark">
                Solicitar acesso aos Comentários do Cidadão
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Preencha os dados abaixo. Sua solicitação será analisada pela equipe GASP/SEAD.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <Field label="Nome completo *">
                <input
                  required
                  value={form.nome_completo}
                  onChange={upd("nome_completo")}
                  className={INP}
                />
              </Field>
              <Field label="CPF *">
                <input
                  required
                  value={form.cpf}
                  onChange={upd("cpf")}
                  className={INP}
                  placeholder="000.000.000-00"
                />
              </Field>
              <Field label="E-mail institucional *">
                <input
                  required
                  type="email"
                  value={form.email_institucional}
                  onChange={upd("email_institucional")}
                  className={INP}
                />
              </Field>
              <Field label="Telefone institucional">
                <input value={form.telefone} onChange={upd("telefone")} className={INP} />
              </Field>
              <Field label="Órgão / Entidade *">
                <input required value={form.orgao} onChange={upd("orgao")} className={INP} />
              </Field>
              <Field label="Unidade de lotação *">
                <input required value={form.unidade} onChange={upd("unidade")} className={INP} />
              </Field>
              <Field label="Cargo / Função *">
                <input required value={form.cargo} onChange={upd("cargo")} className={INP} />
              </Field>
              <Field label="Perfil de acesso solicitado *">
                <select
                  required
                  value={form.perfil_solicitado}
                  onChange={upd("perfil_solicitado")}
                  className={INP}
                >
                  {PERFIS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <Field label="Justificativa para acesso aos comentários *">
              <textarea
                required
                value={form.justificativa}
                onChange={upd("justificativa")}
                rows={4}
                className={INP}
                placeholder="Descreva a finalidade institucional do acesso."
              />
            </Field>

            <label className="flex cursor-pointer items-start gap-2 rounded-lg bg-secondary/30 p-3 text-xs text-foreground">
              <input
                type="checkbox"
                checked={declaracao}
                onChange={(e) => setDeclaracao(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                Declaro estar ciente de que os comentários dos cidadãos podem conter dados pessoais
                ou informações individualizadas, comprometendo-me a utilizar as informações
                exclusivamente para finalidade institucional, observando a LGPD, o sigilo funcional
                quando aplicável e as boas práticas de segurança da informação.
              </span>
            </label>

            {err && <p className="text-xs text-destructive">{err}</p>}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-input bg-background px-4 py-2 text-sm"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={sending}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60"
              >
                {sending && <Loader2 className="h-4 w-4 animate-spin" />}
                Enviar solicitação de acesso
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

const INP =
  "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/30";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}
