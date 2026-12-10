ALTER TABLE public.preauthorized_comment_users
ADD COLUMN perfil_acesso text NOT NULL DEFAULT 'comentarios';

ALTER TABLE public.preauthorized_comment_users
ADD CONSTRAINT preauthorized_comment_users_perfil_acesso_check
CHECK (perfil_acesso IN ('comentarios', 'acesso_pleno'));

CREATE OR REPLACE FUNCTION public.sync_current_user_preauthorized_role()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  should_have_full_access boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1
    FROM auth.users u
    JOIN public.preauthorized_comment_users p
      ON p.email = lower(btrim(u.email))
    WHERE u.id = auth.uid()
      AND u.email_confirmed_at IS NOT NULL
      AND p.ativo = true
      AND p.perfil_acesso = 'acesso_pleno'
  ) INTO should_have_full_access;

  IF should_have_full_access THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (auth.uid(), 'admin_gasp'::public.app_role)
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;

  RETURN should_have_full_access;
END;
$$;

REVOKE ALL ON FUNCTION public.sync_current_user_preauthorized_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.sync_current_user_preauthorized_role() TO authenticated;