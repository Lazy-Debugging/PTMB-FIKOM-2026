-- PTMB 2026 — Badges Tracking System

-- 1. Create user_badges table
create table if not exists public.user_badges (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.users(id) on delete cascade,
  badge_id      text not null,
  created_at    timestamptz not null default now(),
  unique(user_id, badge_id)
);

create index if not exists idx_user_badges_user on public.user_badges(user_id);

-- 2. Update verify_user to include badges array
drop function if exists public.verify_user(text, text);
create or replace function public.verify_user(p_nim text, p_access_code text)
returns table (
  id uuid,
  nim text,
  name text,
  role text,
  group_name text,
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
    and u.role = 'participant'
  limit 1
$$;

-- 3. Update get_user_by_id to include badges array
drop function if exists public.get_user_by_id(uuid);
create or replace function public.get_user_by_id(p_user_id uuid)
returns table (
  id uuid,
  nim text,
  name text,
  role text,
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

-- 4. Recreate leaderboard view to include badges
drop view if exists public.leaderboard;
create view public.leaderboard as
  select
    u.id, u.name, u.nim, u.group_id,
    coalesce(sum(c.points), 0) as points,
    coalesce(
      (select array_agg(b.badge_id) from public.user_badges b
       where b.user_id = u.id),
      '{}'::text[]
    ) as badges
  from public.users u
  left join public.unlocks un on un.user_id = u.id
  left join public.challenges c on c.id = un.challenge_id
  where u.role = 'participant'
  group by u.id, u.name, u.nim, u.group_id
  order by points desc;

-- 5. Create evaluate_badges function
create or replace function public.evaluate_badges(p_user_id uuid, p_challenge_id uuid)
returns text[] as $$
declare
  v_unlock_count int;
  v_user_unlocks int;
  v_total_challenges int;
  v_user_points int;
  v_max_points int;
  v_new_badges text[] := '{}';
begin
  -- 1. Speed Demon & First Blood
  -- Count how many people unlocked this challenge before or at the same time
  select count(*) into v_unlock_count 
  from public.unlocks 
  where challenge_id = p_challenge_id;

  if v_unlock_count = 1 then
    -- First blood
    insert into public.user_badges (user_id, badge_id) 
    values (p_user_id, 'first_blood') 
    on conflict do nothing;
    if found then v_new_badges := array_append(v_new_badges, 'first_blood'); end if;
  end if;

  if v_unlock_count <= 10 then
    -- Speed demon
    insert into public.user_badges (user_id, badge_id) 
    values (p_user_id, 'speed_demon') 
    on conflict do nothing;
    if found then v_new_badges := array_append(v_new_badges, 'speed_demon'); end if;
  end if;

  -- 2. Completionist
  select count(*) into v_total_challenges from public.challenges where status = 'open';
  select count(*) into v_user_unlocks from public.unlocks where user_id = p_user_id;
  
  if v_user_unlocks >= v_total_challenges and v_total_challenges > 0 then
    insert into public.user_badges (user_id, badge_id) 
    values (p_user_id, 'completionist') 
    on conflict do nothing;
    if found then v_new_badges := array_append(v_new_badges, 'completionist'); end if;
  end if;

  -- 3. King of the Hill
  -- Check if user is rank 1
  select points into v_user_points from public.leaderboard where id = p_user_id;
  select max(points) into v_max_points from public.leaderboard;

  if v_user_points >= v_max_points and v_max_points > 0 then
    insert into public.user_badges (user_id, badge_id) 
    values (p_user_id, 'king_of_the_hill') 
    on conflict do nothing;
    if found then v_new_badges := array_append(v_new_badges, 'king_of_the_hill'); end if;
  end if;

  return v_new_badges;
end;
$$ language plpgsql security definer;
