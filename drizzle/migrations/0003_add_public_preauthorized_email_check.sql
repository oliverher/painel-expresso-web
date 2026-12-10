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
GRANT EXECUTE ON FUNCTION public.is_email_preauthorized_for_comments(text) TO anon, authenticated, service_role;