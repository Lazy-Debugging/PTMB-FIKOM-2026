-- PTMB 2026 — Seed Data (untuk development & gladi bersih)
-- Jalankan setelah 00001 + 00002
-- Reset: truncate semua tabel lalu jalankan ulang file ini

-- ========== ADMIN ==========
-- PIN admin: (GANTI saat production!)
insert into public.users (id, nim, name, access_code_hash, role, group_name) values
  ('a0000000-0000-0000-0000-000000000001', 'ADMIN001', 'Admin PTMB', crypt('CYBER-0X26', gen_salt('bf', 10)), 'admin', null)
on conflict (nim) do update set access_code_hash = excluded.access_code_hash;

-- ========== PESERTA DUMMY (3 akun) ==========
-- Kode akses: ABC123, DEF456, GHI789
insert into public.users (nim, name, access_code_hash, role, group_name) values
  ('L20012345', 'Andi Saputra',  crypt('ABC123', gen_salt('bf', 10)), 'participant', 'Kelompok 1'),
  ('L20012346', 'Budi Hartono',  crypt('DEF456', gen_salt('bf', 10)), 'participant', 'Kelompok 1'),
  ('L20012347', 'Citra Lestari', crypt('GHI789', gen_salt('bf', 10)), 'participant', 'Kelompok 2')
on conflict (nim) do update set access_code_hash = excluded.access_code_hash;

-- ========== CHALLENGES DUMMY ==========
insert into public.challenges (name, location, points, session_day, status, icon, color) values
  ('Pos 1 — Ice Breaking', 'Aula Utama',   20, 1, 'open',   'Flame',    'orange'),
  ('Pos 2 — Games Tebak',  'Ruang 201',    30, 1, 'open',   'Gamepad',  'blue'),
  ('Pos 3 — Photo Challenge', 'Lobby',     25, 1, 'open',   'Camera',   'purple'),
  ('Pos 4 — Quiz Fikom',   'Ruang 202',    40, 1, 'closed', 'Brain',    'green'),
  ('Pos 5 — Kesan Pesan',  'Aula Utama',   15, 2, 'closed', 'MessageSquare', 'pink')
on conflict do nothing;

-- ========== QNA SESSIONS DUMMY ==========
insert into public.qna_sessions (title, speaker, time, status, day) values
  ('Talk Show: Karir Komunikasi', 'Bapak Andi Wijaya', '10:00', 'locked', 1),
  ('Sharing: Life as Content Creator', 'Kak Sinta Putri', '13:00', 'locked', 1)
on conflict do nothing;

-- ========== SETTINGS DEFAULT (sudah di-insert di 00001, pastikan) ==========
insert into public.app_settings (key, value) values
  ('wall_mode', 'hidden'),
  ('event_day', '1'),
  ('maintenance', 'false')
on conflict (key) do update set value = excluded.value;

-- ========== NOTE ==========
-- Hash access_code_hash di-generate langsung oleh crypt() + gen_salt('bf', 10) saat insert.
-- Untuk ganti kode akses: update users set access_code_hash = crypt('KODEBARU', gen_salt('bf', 10)) where nim = 'NIM';
-- GANTI PIN admin saat production!
