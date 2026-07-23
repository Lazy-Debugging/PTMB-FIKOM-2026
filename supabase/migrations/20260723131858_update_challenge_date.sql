-- Tambahkan kolom session_date (DATE) ke tabel challenges
ALTER TABLE public.challenges ADD COLUMN IF NOT EXISTS session_date DATE;

-- Update data yang ada untuk berjaga-jaga
UPDATE public.challenges SET session_date = CURRENT_DATE WHERE session_date IS NULL;

-- Kosongkan peserta saat ini sesuai permintaan (hanya role participant)
DELETE FROM public.users WHERE role = 'participant';
