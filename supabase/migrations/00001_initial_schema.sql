  -- PTMB 2026 — Initial Schema
  -- Patuh skema EVENT_READINESS_PLAN.md §B2
  -- Semua nama kolom DB snake_case; API return camelCase (mapping di app layer)

  -- Extensions
  create extension if not exists "pgcrypto";

  -- ========== USERS ==========
  create table if not exists public.users (
    id              uuid primary key default gen_random_uuid(),
    nim             text not null unique,
    name            text not null,
    access_code_hash text not null,
    role            text not null default 'participant' check (role in ('participant', 'admin')),
    group_name      text,
    created_at      timestamptz not null default now()
  );

  -- ========== CHALLENGES (panitia) ==========
  create table if not exists public.challenges (
    id            uuid primary key default gen_random_uuid(),
    name          text not null,
    location      text,
    points        integer not null default 10 check (points >= 5 and points <= 500 and points % 5 = 0),
    session_day   integer default 1 check (session_day in (1, 2)),
    status        text not null default 'closed' check (status in ('open', 'closed')),
    qr_secret     text not null default encode(gen_random_bytes(32), 'hex'),
    manual_code   text not null default upper(substring(encode(gen_random_bytes(4), 'hex') for 6)),
    icon          text default 'MapPin',
    color         text default 'blue',
    created_at    timestamptz not null default now()
  );

  -- ========== UNLOCKS ==========
  create table if not exists public.unlocks (
    id            uuid primary key default gen_random_uuid(),
    user_id       uuid not null references public.users(id) on delete cascade,
    challenge_id  uuid not null references public.challenges(id) on delete cascade,
    unlocked_at   timestamptz not null default now(),
    unique(user_id, challenge_id)
  );

  -- ========== WALL MESSAGES ==========
  create table if not exists public.wall_messages (
    id            uuid primary key default gen_random_uuid(),
    user_id       uuid references public.users(id) on delete set null,
    author_name   text,
    content       text not null check (char_length(content) <= 200),
    session       text not null check (session in ('kesan', 'pesan')),
    color         integer not null default 0 check (color >= 0 and color <= 5),
    is_anonymous  boolean not null default true,
    is_hidden     boolean not null default false,
    created_at    timestamptz not null default now()
  );

  -- ========== QNA SESSIONS ==========
  create table if not exists public.qna_sessions (
    id            uuid primary key default gen_random_uuid(),
    title         text not null,
    speaker       text,
    time          text,
    status        text not null default 'locked' check (status in ('open', 'locked')),
    day           integer default 1,
    created_at    timestamptz not null default now()
  );

  -- ========== QNA QUESTIONS ==========
  create table if not exists public.qna_questions (
    id            uuid primary key default gen_random_uuid(),
    session_id    uuid not null references public.qna_sessions(id) on delete cascade,
    user_id       uuid references public.users(id) on delete set null,
    author_name   text,
    content       text not null check (char_length(content) <= 300),
    is_anonymous  boolean not null default true,
    upvotes       integer not null default 0,
    is_answered   boolean not null default false,
    is_hidden     boolean not null default false,
    created_at    timestamptz not null default now()
  );

  -- ========== QNA VOTES ==========
  create table if not exists public.qna_votes (
    id            uuid primary key default gen_random_uuid(),
    question_id   uuid not null references public.qna_questions(id) on delete cascade,
    user_id       uuid not null references public.users(id) on delete cascade,
    created_at    timestamptz not null default now(),
    unique(question_id, user_id)
  );

  -- ========== APP SETTINGS ==========
  create table if not exists public.app_settings (
    key           text primary key,
    value         text not null
  );

  insert into public.app_settings (key, value) values
    ('wall_mode', 'hidden'),
    ('event_day', '1'),
    ('maintenance', 'false')
  on conflict do nothing;

  -- ========== ADMIN LOGS ==========
  create table if not exists public.admin_logs (
    id            uuid primary key default gen_random_uuid(),
    admin_id      uuid references public.users(id) on delete set null,
    action        text not null,
    target        text,
    created_at    timestamptz not null default now()
  );

  -- ========== ERROR LOGS ==========
  create table if not exists public.error_logs (
    id            uuid primary key default gen_random_uuid(),
    endpoint      text,
    error         text not null,
    payload_summary text,
    created_at    timestamptz not null default now()
  );

  -- ========== INDEXES ==========
  create index idx_users_nim on public.users(nim);
  create index idx_unlocks_user on public.unlocks(user_id);
  create index idx_unlocks_challenge on public.unlocks(challenge_id);
  create index idx_wall_created on public.wall_messages(created_at desc);
  create index idx_wall_session on public.wall_messages(session);
  create index idx_qna_questions_session on public.qna_questions(session_id);
  create index idx_qna_questions_hidden on public.qna_questions(is_hidden);
  create index idx_qna_votes_question on public.qna_votes(question_id);
  create index idx_qna_votes_user on public.qna_votes(user_id);

  -- ========== VIEW: challenges_public (tanpa qr_secret & manual_code) ==========
  create or replace view public.challenges_public as
    select id, name, location, points, session_day, status, icon, color, created_at
    from public.challenges;

  -- ========== VIEW: leaderboard (server-side hitung poin) ==========
  create or replace view public.leaderboard as
    select
      u.id, u.name, u.nim,
      coalesce(sum(c.points), 0) as points
    from public.users u
    left join public.unlocks un on un.user_id = u.id
    left join public.challenges c on c.id = un.challenge_id
    where u.role = 'participant'
    group by u.id, u.name, u.nim
    order by points desc;
