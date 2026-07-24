-- Fix verify_user and get_user_by_id to support panitia login and return divisi

drop function if exists public.verify_user(text, text);
create or replace function public.verify_user(p_nim text, p_access_code text)
returns table (
  id uuid,
  nim text,
  name text,
  role text,
  group_name text,
  divisi text,
  total_points bigint,
  badges text[]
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
    ) as total_points,
    coalesce(
      (select array_agg(b.badge_id) from public.user_badges b
       where b.user_id = u.id),
      '{}'::text[]
    ) as badges
  from public.users u
  where u.nim = p_nim
    and u.access_code_hash = crypt(p_access_code, u.access_code_hash)
    and (u.role = 'participant' or u.role = 'panitia')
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
  total_points bigint,
  badges text[]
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
    ) as total_points,
    coalesce(
      (select array_agg(b.badge_id) from public.user_badges b
       where b.user_id = u.id),
      '{}'::text[]
    ) as badges
  from public.users u
  where u.id = p_user_id
  limit 1
$$;

-- Pastikan grant execute ke anon agar login bisa dipakai
grant execute on function public.verify_user(text, text) to anon, authenticated;
grant execute on function public.get_user_by_id(uuid) to anon, authenticated;
