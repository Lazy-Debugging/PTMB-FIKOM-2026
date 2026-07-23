-- PTMB 2026 — Reset Script (untuk gladi bersih)
-- Jalankan ini SEBELUM event untuk reset ke kondisi bersih
-- WARNING: ini menghapus SEMUA data peserta, unlocks, wall, qna

-- Simpan admin (jangan hapus)
-- Reset peserta
delete from public.users where role = 'participant';

-- Reset unlocks
delete from public.unlocks;

-- Reset wall
delete from public.wall_messages;

-- Reset QnA
delete from public.qna_votes;
delete from public.qna_questions;
delete from public.qna_sessions;

-- Reset admin logs
delete from public.admin_logs;

-- Reset error logs
delete from public.error_logs;

-- Reset settings ke default
update public.app_settings set value = 'hidden' where key = 'wall_mode';
update public.app_settings set value = '1' where key = 'event_day';
update public.app_settings set value = 'false' where key = 'maintenance';

-- Reset challenge status
update public.challenges set status = 'closed';

-- Jalankan ulang seed data (00003_seed_data.sql) jika perlu
-- Atau import peserta via CSV melalui admin UI
