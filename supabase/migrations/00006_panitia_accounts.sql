alter table public.users drop constraint if exists users_role_check;
alter table public.users add constraint users_role_check check (role in ('participant', 'panitia', 'admin'));

create table if not exists public.panitia_challenge_assignments (
  user_id      uuid not null references public.users(id) on delete cascade,
  challenge_id uuid not null references public.challenges(id) on delete cascade,
  created_at   timestamptz not null default now(),
  primary key (user_id, challenge_id)
);

alter table public.panitia_challenge_assignments enable row level security;

create index if not exists idx_panitia_assignments_user
  on public.panitia_challenge_assignments(user_id);
create index if not exists idx_panitia_assignments_challenge
  on public.panitia_challenge_assignments(challenge_id);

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
    and u.role in ('participant', 'panitia')
  limit 1
$$;

grant execute on function public.verify_user(text, text) to anon, authenticated;
