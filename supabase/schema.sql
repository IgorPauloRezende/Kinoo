-- Kinoo Authentication, Profiles & Security Tokens Schema (Supabase PostgreSQL)
-- Execute este script no SQL Editor do seu projeto Supabase.

-- 1. Tabela de perfis de usuários vinculada a auth.users
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) between 2 and 120),
  email text not null,
  preferred_plan text not null default 'premium' check (preferred_plan in ('ads', 'standard', 'premium')),
  avatar_url text null,
  email_verified_at timestamptz null,
  welcome_email_sent_at timestamptz null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

alter table public.profiles add column if not exists avatar_url text null;

create index if not exists idx_profiles_email_lower on public.profiles (lower(email));

-- 2. Atualização automática de updated_at
create or replace function public.set_profiles_updated_at()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.updated_at := timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row
  execute function public.set_profiles_updated_at();

-- 3. Sincronização automática ao criar usuário em auth.users
create or replace function public.handle_new_kinoo_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  resolved_name text;
begin
  resolved_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(split_part(coalesce(new.email, 'Membro Kinoo'), '@', 1)), ''),
    'Membro Kinoo'
  );

  insert into public.profiles (id, full_name, email, email_verified_at)
  values (
    new.id,
    left(resolved_name, 120),
    coalesce(new.email, ''),
    new.email_confirmed_at
  )
  on conflict (id) do update
    set full_name = excluded.full_name,
        email = excluded.email,
        email_verified_at = coalesce(public.profiles.email_verified_at, excluded.email_verified_at);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_kinoo_user();

-- 4. Row Level Security (RLS) estrita para public.profiles
alter table public.profiles enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "Users can update own safe profile fields" on public.profiles;
create policy "Users can update own safe profile fields"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Bloqueia acesso anônimo explícito
revoke all on public.profiles from anon;
grant select, insert, update on public.profiles to authenticated;

-- 5. Tabela interna para tokens únicos de confirmação/recuperação e códigos OTP de 6 dígitos
-- Acesso restrito exclusivamente ao backend via Service Role (nenhuma policy para anon/authenticated).
create table if not exists public.auth_security_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  email text not null,
  purpose text not null check (purpose in ('email_confirm', 'password_reset', 'otp_verify')),
  token_hash text not null unique,
  supabase_token_hash text null,
  attempts integer not null default 0,
  max_attempts integer not null default 5,
  expires_at timestamptz not null,
  consumed_at timestamptz null,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_auth_tokens_lookup
  on public.auth_security_tokens (purpose, lower(email), expires_at desc);

alter table public.auth_security_tokens enable row level security;

revoke all on public.auth_security_tokens from anon, authenticated;
