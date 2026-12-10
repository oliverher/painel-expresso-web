
-- Solicitações de acesso aos Comentários do Cidadão (Fase 1)
create table public.access_requests (
  id uuid primary key default gen_random_uuid(),
  nome_completo text not null,
  cpf text not null,
  email_institucional text not null,
  orgao text not null,
  unidade text not null,
  cargo text not null,
  telefone text,
  justificativa text not null,
  perfil_solicitado text not null,
  declaracao_lgpd boolean not null default false,
  status text not null default 'pendente',
  created_at timestamptz not null default now()
);

grant insert on public.access_requests to anon, authenticated;
grant select on public.access_requests to authenticated;
grant all on public.access_requests to service_role;

alter table public.access_requests enable row level security;

create policy "anyone_can_submit_request" on public.access_requests
  for insert to anon, authenticated
  with check (declaracao_lgpd = true);

create policy "auth_users_read_own_requests" on public.access_requests
  for select to authenticated
  using (email_institucional = (select email from auth.users where id = auth.uid()));

-- Perfis com flag de acesso aos comentários
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  comments_access boolean not null default false,
  created_at timestamptz not null default now()
);

grant select on public.profiles to authenticated;
grant all on public.profiles to service_role;

alter table public.profiles enable row level security;

create policy "users_read_own_profile" on public.profiles
  for select to authenticated
  using (id = auth.uid());

-- Trigger: cria profile no signup; concede acesso automático ao admin inicial
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, comments_access)
  values (
    new.id,
    new.email,
    lower(coalesce(new.email,'')) = 'jdmaninho@gmail.com'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
