-- Add email column to users
ALTER TABLE public.users ADD COLUMN email text;

-- Backfill existing users using their NIM
UPDATE public.users 
SET email = nim || '@student.unika.ac.id'
WHERE email IS NULL;

-- Make it NOT NULL
ALTER TABLE public.users ALTER COLUMN email SET NOT NULL;

-- Create an index to quickly find users by email if needed
CREATE INDEX IF NOT EXISTS users_email_idx ON public.users(email);
