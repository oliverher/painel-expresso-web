
-- 1. Create app_role enum (perfis de acesso)
CREATE TYPE public.app_role AS ENUM ('admin_gasp', 'gestor', 'analista', 'consulta');

-- 2. user_roles table
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  granted_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- 3. Security-definer helpers
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
      AND (expires_at IS NULL OR expires_at > now())
  )
$$;

CREATE OR REPLACE FUNCTION public.is_admin_gasp(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_role(_user_id, 'admin_gasp'::public.app_role)
$$;

-- 4. Policies on user_roles
CREATE POLICY user_roles_self_read ON public.user_roles
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY user_roles_admin_read_all ON public.user_roles
  FOR SELECT TO authenticated USING (public.is_admin_gasp(auth.uid()));
CREATE POLICY user_roles_admin_insert ON public.user_roles
  FOR INSERT TO authenticated WITH CHECK (public.is_admin_gasp(auth.uid()));
CREATE POLICY user_roles_admin_update ON public.user_roles
  FOR UPDATE TO authenticated USING (public.is_admin_gasp(auth.uid())) WITH CHECK (public.is_admin_gasp(auth.uid()));
CREATE POLICY user_roles_admin_delete ON public.user_roles
  FOR DELETE TO authenticated USING (public.is_admin_gasp(auth.uid()));

-- 5. Extend access_requests
ALTER TABLE public.access_requests
  ADD COLUMN IF NOT EXISTS reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewed_at timestamptz,
  ADD COLUMN IF NOT EXISTS review_notes text,
  ADD COLUMN IF NOT EXISTS granted_role public.app_role,
  ADD COLUMN IF NOT EXISTS access_expires_at timestamptz;

-- Admin policies for access_requests
CREATE POLICY access_requests_admin_read_all ON public.access_requests
  FOR SELECT TO authenticated USING (public.is_admin_gasp(auth.uid()));
CREATE POLICY access_requests_admin_update ON public.access_requests
  FOR UPDATE TO authenticated USING (public.is_admin_gasp(auth.uid())) WITH CHECK (public.is_admin_gasp(auth.uid()));

-- 6. Profiles: admins can read all and update comments_access
CREATE POLICY profiles_admin_read_all ON public.profiles
  FOR SELECT TO authenticated USING (public.is_admin_gasp(auth.uid()));
CREATE POLICY profiles_admin_update ON public.profiles
  FOR UPDATE TO authenticated USING (public.is_admin_gasp(auth.uid())) WITH CHECK (public.is_admin_gasp(auth.uid()));

-- 7. Update handle_new_user trigger: also grant admin role to seed admin
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  is_seed_admin boolean := lower(coalesce(NEW.email,'')) = 'jdmaninho@gmail.com';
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

-- 8. Ensure trigger exists on auth.users (idempotent)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 9. If the seed admin already exists in auth.users (e.g. signed up earlier),
-- backfill the profile + admin role + approve their pending request.
DO $$
DECLARE
  v_uid uuid;
BEGIN
  SELECT id INTO v_uid FROM auth.users WHERE lower(email) = 'jdmaninho@gmail.com' LIMIT 1;
  IF v_uid IS NOT NULL THEN
    INSERT INTO public.profiles (id, email, comments_access)
    VALUES (v_uid, 'jdmaninho@gmail.com', true)
    ON CONFLICT (id) DO UPDATE SET comments_access = true;

    INSERT INTO public.user_roles (user_id, role)
    VALUES (v_uid, 'admin_gasp')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
END $$;

-- 10. Pre-approve the existing access request (if pending) for the seed admin
UPDATE public.access_requests
SET status = 'aprovado',
    granted_role = 'admin_gasp',
    reviewed_at = now(),
    review_notes = 'Aprovação inicial automática do administrador-semente GASP/SEAD.'
WHERE lower(email_institucional) = 'jdmaninho@gmail.com'
  AND status = 'pendente';
