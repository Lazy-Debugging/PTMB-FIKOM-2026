-- PTMB 2026 — Auth Helper Functions
-- Fungsi SQL untuk verifikasi password (crypt) dan generate hash

-- Pastikan pgcrypto tersedia (crypt & gen_salt)
create extension if not exists pgcrypto;

-- Fungsi: verify_user(nim, access_code) → return user row jika match
create or replace function public.verify_user(p_nim text, p_access_code text)
returns table (
  id uuid,
  nim text,
  name text,
  role text,
  group_name text,
  total_points bigint
)
language sql
security definer
set search_path = public, extensions
as $$
  select
    u.id,
    u.nim,
    u.name,
    u.role,
    u.group_name,
    coalesce(
      (select sum(c.points) from public.unlocks un
       join public.challenges c on c.id = un.challenge_id
       where un.user_id = u.id),
      0
    ) as total_points
  from public.users u
  where u.nim = p_nim
    and u.access_code_hash = crypt(p_access_code, u.access_code_hash)
    and u.role = 'participant'
  limit 1
$$;

-- Fungsi: verify_admin(passphrase) → return admin row jika match
create or replace function public.verify_admin(p_passphrase text)
returns table (
  id uuid,
  name text,
  role text
)
language sql
security definer
set search_path = public, extensions
as $$
  select id, name, role
  from public.users
  where nim = 'ADMIN001'
    and access_code_hash = crypt(p_passphrase, access_code_hash)
    and role = 'admin'
  limit 1
$$;

-- Fungsi: hash_access_code(plaintext) → return bcrypt hash
create or replace function public.hash_access_code(p_code text)
returns text
language sql
security definer
set search_path = public, extensions
as $$
  select crypt(p_code, gen_salt('bf', 10))
$$;

-- Fungsi: get_user_by_id(user_id) → return user dengan total poin
create or replace function public.get_user_by_id(p_user_id uuid)
returns table (
  id uuid,
  nim text,
  name text,
  role text,
  total_points bigint
)
language sql
security definer
set search_path = public, extensions
as $$
  select
    u.id,
    u.nim,
    u.name,
    u.role,
    coalesce(
      (select sum(c.points) from public.unlocks un
       join public.challenges c on c.id = un.challenge_id
       where un.user_id = u.id),
      0
    ) as total_points
  from public.users u
  where u.id = p_user_id
  limit 1
$$;

-- Grant execute ke anon + authenticated (RLS tetap aktif, fungsi security definer)
grant execute on function public.verify_user(text, text) to anon, authenticated;
grant execute on function public.verify_admin(text) to anon, authenticated;
grant execute on function public.hash_access_code(text) to anon, authenticated;
grant execute on function public.get_user_by_id(uuid) to anon, authenticated;
