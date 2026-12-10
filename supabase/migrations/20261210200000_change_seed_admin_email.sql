-- Troca o administrador-semente (admin_gasp) para ana.osnunes@goias.gov.br.
-- Quem se cadastrar com este e-mail recebe o papel admin_gasp automaticamente.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  is_seed_admin boolean := lower(btrim(coalesce(NEW.email,''))) = 'ana.osnunes@goias.gov.br';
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

-- Se o novo administrador já existir em auth.users, concede o acesso agora.
DO $$
DECLARE
  v_uid uuid;
BEGIN
  SELECT id INTO v_uid FROM auth.users WHERE lower(email) = 'ana.osnunes@goias.gov.br' LIMIT 1;
  IF v_uid IS NOT NULL THEN
    INSERT INTO public.profiles (id, email, comments_access)
    VALUES (v_uid, 'ana.osnunes@goias.gov.br', true)
    ON CONFLICT (id) DO UPDATE SET comments_access = true;

    INSERT INTO public.user_roles (user_id, role)
    VALUES (v_uid, 'admin_gasp')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
END $$;
