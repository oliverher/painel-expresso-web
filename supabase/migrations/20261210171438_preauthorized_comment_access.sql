CREATE TABLE public.preauthorized_comment_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome_completo text NOT NULL,
  orgao text NOT NULL,
  email text NOT NULL,
  perfil_acesso text NOT NULL DEFAULT 'comentarios',
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT preauthorized_comment_users_email_normalized CHECK (email = lower(btrim(email))),
  CONSTRAINT preauthorized_comment_users_email_unique UNIQUE (email),
  CONSTRAINT preauthorized_comment_users_perfil_acesso_check
    CHECK (perfil_acesso IN ('comentarios', 'acesso_pleno'))
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.preauthorized_comment_users TO authenticated;
GRANT ALL ON public.preauthorized_comment_users TO service_role;

ALTER TABLE public.preauthorized_comment_users ENABLE ROW LEVEL SECURITY;

CREATE POLICY preauthorized_comment_users_admin_select
ON public.preauthorized_comment_users
FOR SELECT TO authenticated
USING (public.is_admin_gasp(auth.uid()));

CREATE POLICY preauthorized_comment_users_admin_insert
ON public.preauthorized_comment_users
FOR INSERT TO authenticated
WITH CHECK (public.is_admin_gasp(auth.uid()));

CREATE POLICY preauthorized_comment_users_admin_update
ON public.preauthorized_comment_users
FOR UPDATE TO authenticated
USING (public.is_admin_gasp(auth.uid()))
WITH CHECK (public.is_admin_gasp(auth.uid()));

CREATE POLICY preauthorized_comment_users_admin_delete
ON public.preauthorized_comment_users
FOR DELETE TO authenticated
USING (public.is_admin_gasp(auth.uid()));

CREATE OR REPLACE FUNCTION public.is_current_user_preauthorized_for_comments()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM auth.users u
    JOIN public.preauthorized_comment_users p
      ON p.email = lower(btrim(u.email))
    WHERE u.id = auth.uid()
      AND u.email_confirmed_at IS NOT NULL
      AND p.ativo = true
  )
$$;

REVOKE ALL ON FUNCTION public.is_current_user_preauthorized_for_comments() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_current_user_preauthorized_for_comments() TO authenticated;

CREATE OR REPLACE FUNCTION public.reject_preauthorized_access_request()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.email_institucional := lower(btrim(NEW.email_institucional));
  IF EXISTS (
    SELECT 1 FROM public.preauthorized_comment_users p
    WHERE p.email = NEW.email_institucional AND p.ativo = true
  ) THEN
    RAISE EXCEPTION 'E-mail pré-autorizado. Entre no sistema com este e-mail institucional.'
      USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER reject_preauthorized_access_request_before_insert
BEFORE INSERT ON public.access_requests
FOR EACH ROW EXECUTE FUNCTION public.reject_preauthorized_access_request();

CREATE OR REPLACE FUNCTION public.set_preauthorized_comment_user_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.email := lower(btrim(NEW.email));
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER normalize_preauthorized_comment_user_before_write
BEFORE INSERT OR UPDATE ON public.preauthorized_comment_users
FOR EACH ROW EXECUTE FUNCTION public.set_preauthorized_comment_user_updated_at();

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

CREATE OR REPLACE FUNCTION public.is_email_preauthorized_for_comments(_email text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.preauthorized_comment_users p
    WHERE p.email = lower(btrim(_email))
      AND p.ativo = true
  )
$$;

REVOKE ALL ON FUNCTION public.is_email_preauthorized_for_comments(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_email_preauthorized_for_comments(text)
TO anon, authenticated, service_role;
