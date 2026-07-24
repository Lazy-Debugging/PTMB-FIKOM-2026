-- 1. Add reveal_code to challenges
ALTER TABLE public.challenges ADD COLUMN IF NOT EXISTS reveal_code TEXT;

-- Generate reveal code for existing challenges
UPDATE public.challenges SET reveal_code = substr(md5(random()::text), 1, 6) WHERE reveal_code IS NULL;

-- 2. Create revealed_challenges table
CREATE TABLE IF NOT EXISTS public.revealed_challenges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    challenge_id UUID NOT NULL REFERENCES public.challenges(id) ON DELETE CASCADE,
    revealed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE(user_id, challenge_id)
);

-- Enable RLS
ALTER TABLE public.revealed_challenges ENABLE ROW LEVEL SECURITY;

-- User can select their own revealed challenges
CREATE POLICY "revealed_challenges_select_self" ON public.revealed_challenges
    FOR SELECT USING (auth.uid() = user_id);
