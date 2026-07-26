-- Drop the existing constraint for session_day
ALTER TABLE public.challenges DROP CONSTRAINT IF EXISTS challenges_session_day_check;

-- Add new constraint to allow 1, 2, and 3
ALTER TABLE public.challenges ADD CONSTRAINT challenges_session_day_check CHECK (session_day IN (1, 2, 3));
