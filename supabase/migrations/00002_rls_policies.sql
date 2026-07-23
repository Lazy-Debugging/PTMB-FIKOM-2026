-- PTMB 2026 — RLS Policies (deny-by-default)
-- Prinsip: client TIDAK PERNAH dipercaya. Semua operasi sensitif via Edge Function (service_role).

-- Enable RLS on ALL tables
alter table public.users            enable row level security;
alter table public.challenges       enable row level security;
alter table public.unlocks          enable row level security;
alter table public.wall_messages    enable row level security;
alter table public.qna_sessions     enable row level security;
alter table public.qna_questions    enable row level security;
alter table public.qna_votes        enable row level security;
alter table public.app_settings     enable row level security;
alter table public.admin_logs       enable row level security;
alter table public.error_logs       enable row level security;

-- ========== USERS ==========
-- User hanya bisa baca barisnya sendiri (tanpa access_code_hash)
create policy "users_select_self" on public.users
  for select using (auth.uid() = id);

-- ========== CHALLENGES ==========
-- Semua user bisa baca challenges_public (view, tanpa secret)
-- Tabel challenges asli: tidak ada policy SELECT untuk anon/auth → deny by default
-- Akses hanya via service_role (Edge Function)

-- ========== UNLOCKS ==========
-- User hanya bisa baca unlock miliknya sendiri
create policy "unlocks_select_self" on public.unlocks
  for select using (auth.uid() = user_id);
-- INSERT/DELETE hanya via service_role (Edge Function)

-- ========== WALL MESSAGES ==========
-- User bisa baca pesan yang tidak hidden
create policy "wall_select_visible" on public.wall_messages
  for select using (is_hidden = false);
-- INSERT: hanya saat wall_mode = open (dicek di Edge Function, service_role insert)
-- Tidak ada policy INSERT/UPDATE/DELETE untuk anon → semua via service_role

-- ========== QNA SESSIONS ==========
-- Semua user bisa baca sesi
create policy "qna_sessions_select_all" on public.qna_sessions
  for select using (true);

-- ========== QNA QUESTIONS ==========
-- User bisa baca pertanyaan yang tidak hidden
create policy "qna_questions_select_visible" on public.qna_questions
  for select using (is_hidden = false);

-- ========== QNA VOTES ==========
-- Tidak ada policy SELECT untuk anon → deny by default (via service_role)
-- INSERT/DELETE via service_role (Edge Function)

-- ========== APP SETTINGS ==========
-- Semua user bisa baca settings (public)
create policy "settings_select_all" on public.app_settings
  for select using (true);
-- UPDATE hanya via service_role (admin Edge Function)

-- ========== ADMIN LOGS / ERROR LOGS ==========
-- Tidak ada policy → deny by default (hanya service_role)

-- ========== CATATAN ==========
-- Semua operasi tulang punggung (login, scan QR, insert wall/qna, vote, moderasi, CRUD)
-- dilakukan via Edge Function yang pakai service_role key → bypass RLS.
-- Client supabase-js (anon key) hanya untuk baca data publik (challenges_public, wall visible, qna visible, settings).
-- Bahkan untuk baca data, disarankan via Edge Function untuk kontrol penuh.
