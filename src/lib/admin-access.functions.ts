import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type AppRole = "admin_gasp" | "gestor" | "analista" | "consulta";

type ApproveInput = {
  requestId: string;
  role: AppRole;
  expiresAt: string | null; // ISO or null
  notes: string | null;
};

type ApproveResult = {
  ok: boolean;
  created: boolean;
  invited: boolean;
  userId: string;
  email: string;
  actionLink?: string | null;
  message: string;
};

async function ensureAdmin(supabase: any, userId: string) {
  const { data, error } = await supabase.rpc("is_admin_gasp", { _user_id: userId });
  if (error) throw new Error("Falha ao verificar permissão de administrador.");
  if (!data) throw new Error("Acesso restrito ao Administrador GASP/SEAD.");
}

export const approveAccessRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: ApproveInput) => {
    if (!d?.requestId || !d?.role) throw new Error("Dados inválidos.");
    return d;
  })
  .handler(async ({ data, context }): Promise<ApproveResult> => {
    await ensureAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // 1. Load the request
    const { data: req, error: reqErr } = await supabaseAdmin
      .from("access_requests")
      .select("*")
      .eq("id", data.requestId)
      .maybeSingle();
    if (reqErr || !req) throw new Error("Solicitação não encontrada.");

    const email = String(req.email_institucional).trim().toLowerCase();
    const redirectTo = `${process.env.SITE_URL || ""}/auth`.replace(/^\/auth$/, "/auth");

    // 2. Check if profile (and therefore auth user) already exists
    const { data: existingProfile } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .eq("email", email)
      .maybeSingle();

    let userId = existingProfile?.id as string | undefined;
    let created = false;
    let invited = false;
    let actionLink: string | null = null;

    if (!userId) {
      // Try invite (creates user + sends email if SMTP configured)
      const inv = await supabaseAdmin.auth.admin.inviteUserByEmail(email, {
        redirectTo: redirectTo || undefined,
        data: {
          nome_completo: req.nome_completo,
          orgao: req.orgao,
          unidade: req.unidade,
          cargo: req.cargo,
        },
      });

      if (inv.error || !inv.data?.user) {
        // Fallback: generate an invite link to share manually
        const gen = await supabaseAdmin.auth.admin.generateLink({
          type: "invite",
          email,
          options: { redirectTo: redirectTo || undefined },
        });
        if (gen.error || !gen.data?.user) {
          throw new Error(
            `Não foi possível criar/convidar o usuário: ${(inv.error || gen.error)?.message ?? "erro desconhecido"}`,
          );
        }
        userId = gen.data.user.id;
        actionLink = gen.data.properties?.action_link ?? null;
      } else {
        userId = inv.data.user.id;
      }
      created = true;
      invited = true;
    }

    // 3. Upsert profile (in case trigger did not run, e.g. user pre-existed)
    await supabaseAdmin
      .from("profiles")
      .upsert({ id: userId!, email, comments_access: true }, { onConflict: "id" });

    // 4. Upsert role with expiry
    await supabaseAdmin
      .from("user_roles")
      .upsert(
        {
          user_id: userId!,
          role: data.role,
          expires_at: data.expiresAt,
          granted_by: context.userId,
        },
        { onConflict: "user_id,role" },
      );

    // 5. Update access_requests
    await supabaseAdmin
      .from("access_requests")
      .update({
        status: "aprovado",
        granted_role: data.role,
        access_expires_at: data.expiresAt,
        review_notes: data.notes,
        reviewed_at: new Date().toISOString(),
        reviewed_by: context.userId,
      })
      .eq("id", data.requestId);

    return {
      ok: true,
      created,
      invited,
      userId: userId!,
      email,
      actionLink,
      message: created
        ? "Usuário criado e convite enviado para definição de senha."
        : "Perfil atualizado para o usuário já existente.",
    };
  });

type ResendInput = { email: string; type?: "invite" | "recovery" };

export const resendAccessLink = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: ResendInput) => {
    if (!d?.email) throw new Error("E-mail obrigatório.");
    return d;
  })
  .handler(async ({ data, context }) => {
    await ensureAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const email = data.email.trim().toLowerCase();
    const redirectTo = `${process.env.SITE_URL || ""}/auth`.replace(/^\/auth$/, "/auth");

    // Determine if user exists via profiles
    const { data: prof } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .eq("email", email)
      .maybeSingle();
    const type = data.type ?? (prof ? "recovery" : "invite");

    const gen = await supabaseAdmin.auth.admin.generateLink({
      type: type as "invite" | "recovery",
      email,
      options: { redirectTo: redirectTo || undefined },
    });
    if (gen.error) throw new Error(`Falha ao gerar link: ${gen.error.message}`);

    return {
      ok: true,
      type,
      actionLink: gen.data.properties?.action_link ?? null,
      message:
        type === "invite"
          ? "Convite reenviado para definição de senha."
          : "Link de redefinição de senha gerado.",
    };
  });
