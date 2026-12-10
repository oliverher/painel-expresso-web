import { useEffect, useMemo, useState } from "react";
import { Check, Loader2, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

type PreauthorizedUser = {
  id: string;
  nome_completo: string;
  orgao: string;
  email: string;
  perfil_acesso: "comentarios" | "acesso_pleno";
  ativo: boolean;
  created_at: string;
};

type FormState = {
  nome_completo: string;
  orgao: string;
  email: string;
  perfil_acesso: "comentarios" | "acesso_pleno";
  ativo: boolean;
};
const EMPTY_FORM: FormState = {
  nome_completo: "",
  orgao: "",
  email: "",
  perfil_acesso: "comentarios",
  ativo: true,
};
const INPUT =
  "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/30";

export function PreauthorizedUsersPanel() {
  const [items, setItems] = useState<PreauthorizedUser[]>([]);
  const [query, setQuery] = useState("");
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setBusy(true);
    setError(null);
    const { data, error: loadError } = await supabase
      .from("preauthorized_comment_users")
      .select("id,nome_completo,orgao,email,perfil_acesso,ativo,created_at")
      .order("nome_completo");
    setBusy(false);
    if (loadError) {
      setError("Não foi possível carregar os usuários pré-autorizados.");
      return;
    }
    setItems(
      (data ?? []).map((item) => ({
        ...item,
        perfil_acesso: item.perfil_acesso === "acesso_pleno" ? "acesso_pleno" : "comentarios",
      })) as PreauthorizedUser[],
    );
  };

  useEffect(() => {
    void load();
  }, []);

  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("pt-BR");
    if (!normalizedQuery) return items;
    return items.filter((item) =>
      `${item.nome_completo} ${item.orgao} ${item.email}`
        .toLocaleLowerCase("pt-BR")
        .includes(normalizedQuery),
    );
  }, [items, query]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
    setError(null);
  };

  const openEdit = (item: PreauthorizedUser) => {
    setEditingId(item.id);
    setForm({
      nome_completo: item.nome_completo,
      orgao: item.orgao,
      email: item.email,
      perfil_acesso: item.perfil_acesso,
      ativo: item.ativo,
    });
    setShowForm(true);
    setError(null);
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const payload = {
      nome_completo: form.nome_completo.trim(),
      orgao: form.orgao.trim(),
      email: form.email.trim().toLowerCase(),
      perfil_acesso: form.perfil_acesso,
      ativo: form.ativo,
    };
    const result = editingId
      ? await supabase.from("preauthorized_comment_users").update(payload).eq("id", editingId)
      : await supabase.from("preauthorized_comment_users").insert(payload);
    setBusy(false);
    if (result.error) {
      setError(
        result.error.code === "23505"
          ? "Este e-mail já está cadastrado."
          : "Não foi possível salvar o usuário.",
      );
      return;
    }
    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    await load();
  };

  const toggleActive = async (item: PreauthorizedUser) => {
    setBusy(true);
    setError(null);
    const { error: updateError } = await supabase
      .from("preauthorized_comment_users")
      .update({ ativo: !item.ativo })
      .eq("id", item.id);
    setBusy(false);
    if (updateError) {
      setError("Não foi possível alterar o status do usuário.");
      return;
    }
    await load();
  };

  const remove = async (item: PreauthorizedUser) => {
    if (!window.confirm(`Excluir ${item.nome_completo} da lista de pré-autorizados?`)) return;
    setBusy(true);
    setError(null);
    const { error: deleteError } = await supabase
      .from("preauthorized_comment_users")
      .delete()
      .eq("id", item.id);
    setBusy(false);
    if (deleteError) {
      setError("Não foi possível excluir o usuário.");
      return;
    }
    await load();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Nome, e-mail ou órgão…"
            className="w-72 rounded-lg border border-input bg-background py-1.5 pl-8 pr-3 text-sm"
          />
        </div>
        <Button size="sm" onClick={openCreate}>
          <Plus /> Adicionar usuário
        </Button>
        <span className="ml-auto text-xs text-muted-foreground">
          {filtered.length} de {items.length}
        </span>
      </div>

      {showForm && (
        <form
          onSubmit={save}
          className="grid gap-3 rounded-lg border border-border bg-secondary/20 p-4 md:grid-cols-2"
        >
          <label className="text-xs">
            <span className="mb-1 block font-medium text-muted-foreground">Nome completo</span>
            <input
              required
              value={form.nome_completo}
              onChange={(event) =>
                setForm((current) => ({ ...current, nome_completo: event.target.value }))
              }
              className={INPUT}
            />
          </label>
          <label className="text-xs">
            <span className="mb-1 block font-medium text-muted-foreground">Órgão</span>
            <input
              required
              value={form.orgao}
              onChange={(event) =>
                setForm((current) => ({ ...current, orgao: event.target.value }))
              }
              className={INPUT}
            />
          </label>
          <label className="text-xs">
            <span className="mb-1 block font-medium text-muted-foreground">
              E-mail institucional
            </span>
            <input
              required
              type="email"
              value={form.email}
              onChange={(event) =>
                setForm((current) => ({ ...current, email: event.target.value }))
              }
              className={INPUT}
            />
          </label>
          <label className="text-xs">
            <span className="mb-1 block font-medium text-muted-foreground">Perfil de Acesso</span>
            <select
              value={form.perfil_acesso}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  perfil_acesso: event.target.value as FormState["perfil_acesso"],
                }))
              }
              className={INPUT}
            >
              <option value="comentarios">Comentários</option>
              <option value="acesso_pleno">Acesso Pleno</option>
            </select>
          </label>
          <label className="flex items-center gap-2 self-end py-2 text-sm">
            <input
              type="checkbox"
              checked={form.ativo}
              onChange={(event) =>
                setForm((current) => ({ ...current, ativo: event.target.checked }))
              }
            />{" "}
            Acesso ativo
          </label>
          <div className="flex gap-2 md:col-span-2">
            <Button type="submit" size="sm" disabled={busy}>
              {busy ? <Loader2 className="animate-spin" /> : <Check />} Salvar
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => setShowForm(false)}>
              <X /> Cancelar
            </Button>
          </div>
        </form>
      )}

      {error && <p className="text-xs text-destructive">{error}</p>}

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead className="bg-secondary/50 text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-3 py-2">Nome</th>
              <th className="px-3 py-2">Órgão</th>
              <th className="px-3 py-2">E-mail</th>
              <th className="px-3 py-2">Perfil de Acesso</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Data de inclusão</th>
              <th className="px-3 py-2 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.map((item) => (
              <tr key={item.id}>
                <td className="px-3 py-2 font-medium text-foreground">{item.nome_completo}</td>
                <td className="px-3 py-2">{item.orgao}</td>
                <td className="px-3 py-2">{item.email}</td>
                <td className="px-3 py-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${item.perfil_acesso === "acesso_pleno" ? "bg-primary/10 text-primary" : "bg-secondary text-muted-foreground"}`}
                  >
                    {item.perfil_acesso === "acesso_pleno" ? "Acesso Pleno" : "Comentários"}
                  </span>
                </td>
                <td className="px-3 py-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${item.ativo ? "bg-success/15 text-success" : "bg-secondary text-muted-foreground"}`}
                  >
                    {item.ativo ? "Ativo" : "Inativo"}
                  </span>
                </td>
                <td className="px-3 py-2 text-muted-foreground">
                  {new Date(item.created_at).toLocaleDateString("pt-BR")}
                </td>
                <td className="px-3 py-2">
                  <div className="flex justify-end gap-1">
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      title="Editar"
                      onClick={() => openEdit(item)}
                    >
                      <Pencil />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => void toggleActive(item)}
                    >
                      {item.ativo ? "Desativar" : "Ativar"}
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      title="Excluir"
                      onClick={() => void remove(item)}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!filtered.length && (
          <p className="py-8 text-center text-sm text-muted-foreground">
            {busy ? "Carregando…" : "Nenhum usuário encontrado."}
          </p>
        )}
      </div>
    </div>
  );
}
