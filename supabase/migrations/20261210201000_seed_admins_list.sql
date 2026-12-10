-- Administradores-semente (admin_gasp): quem se cadastrar com um destes e-mails
-- recebe o papel automaticamente.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  is_seed_admin boolean := lower(btrim(coalesce(NEW.email,''))) IN (
    'ana.osnunes@goias.gov.br',
    'carlos.holiveira@goias.gov.br'
  );
BEGIN
  INSERT INTO public.profiles (id, email, comments_access)
  VALUES (NEW.id, NEW.email, is_seed_admin)
  ON CONFLICT (id) DO NOTHING;

  IF is_seed_admin THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'admin_gasp')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT id, lower(email) AS email FROM auth.users
    WHERE lower(email) IN ('ana.osnunes@goias.gov.br', 'carlos.holiveira@goias.gov.br')
  LOOP
    INSERT INTO public.profiles (id, email, comments_access)
    VALUES (r.id, r.email, true)
    ON CONFLICT (id) DO UPDATE SET comments_access = true;

    INSERT INTO public.user_roles (user_id, role)
    VALUES (r.id, 'admin_gasp')
    ON CONFLICT (user_id, role) DO NOTHING;
  END LOOP;
END $$;
