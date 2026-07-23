-- PTMB 2026 — Groups table + group leaderboard view
-- Menambahkan tabel groups untuk manajemen kelompok
-- dan view untuk leaderboard akumulasi per kelompok

-- ========== GROUPS TABLE ==========
create table if not exists public.groups (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique,
  created_at  timestamptz not null default now()
);

-- ========== ADD group_id TO users ==========
alter table public.users add column if not exists group_id uuid references public.groups(id) on delete set null;

-- Migrate existing group_name → group_id
insert into public.groups (name)
select distinct group_name from public.users
where group_name is not null and group_name != ''
on conflict (name) do nothing;

update public.users u
set group_id = g.id
from public.groups g
where u.group_name = g.name and u.group_id is null;

-- ========== INDEX ==========
create index if not exists idx_users_group on public.users(group_id);

-- ========== VIEW: leaderboard (updated with group_id) ==========
drop view if exists public.leaderboard;
create view public.leaderboard as
  select
    u.id, u.name, u.nim, u.group_id,
    coalesce(sum(c.points), 0) as points
  from public.users u
  left join public.unlocks un on un.user_id = u.id
  left join public.challenges c on c.id = un.challenge_id
  where u.role = 'participant'
  group by u.id, u.name, u.nim, u.group_id
  order by points desc;

-- ========== VIEW: leaderboard_groups ==========
create or replace view public.leaderboard_groups as
  select
    g.id, g.name,
    coalesce(sum(c.points), 0) as points,
    count(distinct u.id) as member_count
  from public.groups g
  left join public.users u on u.group_id = g.id and u.role = 'participant'
  left join public.unlocks un on un.user_id = u.id
  left join public.challenges c on c.id = un.challenge_id
  group by g.id, g.name
  order by points desc;
