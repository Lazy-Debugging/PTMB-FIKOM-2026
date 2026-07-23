-- PTMB 2026 - Migration 7: Add divisi and group mentor linking

-- 1. Add divisi to users table
alter table public.users add column if not exists divisi text;

-- 2. Add panitia_id to groups table to link a group to a mentor (panitia)
alter table public.groups add column if not exists panitia_id uuid references public.users(id) on delete set null;

-- 3. Update auth functions to include divisi
drop function if exists public.verify_user(text, text);
create or replace function public.verify_user(p_nim text, p_access_code text)
returns table (
  id uuid,
  nim text,
  name text,
  role text,
  group_name text,
  divisi text,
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
    u.divisi,
    coalesce(
      (select sum(c.points) from public.unlocks un
       join public.challenges c on c.id = un.challenge_id
       where un.user_id = u.id),
      0
    ) as total_points
  from public.users u
  where u.nim = p_nim
    and u.access_code_hash = crypt(p_access_code, u.access_code_hash)
    and u.role in ('participant', 'panitia')
  limit 1
$$;

drop function if exists public.get_user_by_id(uuid);
create or replace function public.get_user_by_id(p_user_id uuid)
returns table (
  id uuid,
  nim text,
  name text,
  role text,
  group_name text,
  divisi text,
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
    u.divisi,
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

grant execute on function public.verify_user(text, text) to anon, authenticated;
grant execute on function public.get_user_by_id(uuid) to anon, authenticated;
