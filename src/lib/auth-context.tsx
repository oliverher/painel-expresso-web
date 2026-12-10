import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

type Profile = { id: string; email: string | null; comments_access: boolean };
export type AppRole = "admin_gasp" | "gestor" | "analista" | "consulta";

type AuthCtx = {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  roles: AppRole[];
  isAdmin: boolean;
  hasCommentsAccess: boolean;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
};

const Ctx = createContext<AuthCtx>({
  session: null,
  user: null,
  profile: null,
  roles: [],
  isAdmin: false,
  hasCommentsAccess: false,
  loading: true,
  signIn: async () => ({ error: "not ready" }),
  signUp: async () => ({ error: "not ready" }),
  signOut: async () => {},
  refreshProfile: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [preauthorized, setPreauthorized] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadProfileAndRoles = async (uid: string | undefined) => {
    if (!uid) {
      setProfile(null);
      setRoles([]);
      setPreauthorized(false);
      return;
    }
    const [{ data: prof }, { data: rrows }, { data: isPreauthorized }, { data: hasFullAccess }] =
      await Promise.all([
        supabase.from("profiles").select("id,email,comments_access").eq("id", uid).maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", uid),
        supabase.rpc("is_current_user_preauthorized_for_comments"),
        supabase.rpc("sync_current_user_preauthorized_role"),
      ]);
    setProfile((prof as Profile) ?? null);
    const loadedRoles = ((rrows as { role: AppRole }[] | null) ?? []).map((r) => r.role);
    setRoles(
      hasFullAccess === true && !loadedRoles.includes("admin_gasp")
        ? [...loadedRoles, "admin_gasp"]
        : loadedRoles,
    );
    setPreauthorized(isPreauthorized === true);
  };

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      setTimeout(() => loadProfileAndRoles(s?.user?.id), 0);
    });
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      loadProfileAndRoles(data.session?.user?.id).finally(() => setLoading(false));
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const signIn: AuthCtx["signIn"] = async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error?.message ?? null };
  };
  const signUp: AuthCtx["signUp"] = async (email, password) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: typeof window !== "undefined" ? window.location.origin : undefined,
      },
    });
    return { error: error?.message ?? null };
  };
  const signOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
    setRoles([]);
    setPreauthorized(false);
  };
  const refreshProfile = async () => {
    await loadProfileAndRoles(session?.user?.id);
  };

  const isAdmin = roles.includes("admin_gasp");
  const hasCommentsAccess = !!profile?.comments_access || preauthorized;

  return (
    <Ctx.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        roles,
        isAdmin,
        hasCommentsAccess,
        loading,
        signIn,
        signUp,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  return useContext(Ctx);
}
