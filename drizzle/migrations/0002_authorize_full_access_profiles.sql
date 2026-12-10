CREATE OR REPLACE FUNCTION public.is_admin_gasp(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    public.has_role(_user_id, 'admin_gasp'::public.app_role)
    OR EXISTS (
      SELECT 1
      FROM auth.users u
      JOIN public.preauthorized_comment_users p
        ON p.email = lower(btrim(u.email))
      WHERE u.id = _user_id
        AND u.email_confirmed_at IS NOT NULL
        AND p.ativo = true
        AND p.perfil_acesso = 'acesso_pleno'
    )
$$;

CREATE OR REPLACE FUNCTION public.sync_current_user_preauthorized_role()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_admin_gasp(auth.uid())
$$;

REVOKE ALL ON FUNCTION public.is_admin_gasp(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin_gasp(uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.sync_current_user_preauthorized_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.sync_current_user_preauthorized_role() TO authenticated;