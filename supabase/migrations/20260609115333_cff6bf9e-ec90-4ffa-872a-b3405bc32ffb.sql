
-- Helper: e-mail do usuário logado a partir do JWT (sem tocar em auth.users)
CREATE OR REPLACE FUNCTION public.current_user_email()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT lower(coalesce(
    nullif(current_setting('request.jwt.claim.email', true), ''),
    (current_setting('request.jwt.claims', true)::jsonb ->> 'email')
  ))
$$;

GRANT EXECUTE ON FUNCTION public.current_user_email() TO authenticated, anon;

-- Recria a política que estava acessando auth.users
DROP POLICY IF EXISTS auth_users_read_own_requests ON public.access_requests;

CREATE POLICY auth_users_read_own_requests
ON public.access_requests
FOR SELECT
TO authenticated
USING (lower(email_institucional) = public.current_user_email());
