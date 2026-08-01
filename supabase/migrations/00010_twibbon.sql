-- PTMB 2026 — Twibbon frames & filters

-- ========== TWIBBON FRAMES ==========
CREATE TABLE IF NOT EXISTS public.twibbon_frames (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name            text NOT NULL,
  video_url       text NOT NULL,
  thumbnail_url   text,
  target_role     text NOT NULL DEFAULT 'all' CHECK (target_role IN ('participant', 'panitia', 'all')),
  target_group_id uuid REFERENCES public.groups(id) ON DELETE SET NULL,
  is_active       boolean NOT NULL DEFAULT true,
  created_at      timestamptz NOT NULL DEFAULT now()
);

-- ========== TWIBBON FILTERS ==========
CREATE TABLE IF NOT EXISTS public.twibbon_filters (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name            text NOT NULL,
  css_filter      text NOT NULL DEFAULT 'none',
  overlay_url     text,
  target_role     text NOT NULL DEFAULT 'all' CHECK (target_role IN ('participant', 'panitia', 'all')),
  target_group_id uuid REFERENCES public.groups(id) ON DELETE SET NULL,
  is_active       boolean NOT NULL DEFAULT true,
  created_at      timestamptz NOT NULL DEFAULT now()
);

-- ========== INDEXES ==========
CREATE INDEX IF NOT EXISTS idx_twibbon_frames_role ON public.twibbon_frames(target_role);
CREATE INDEX IF NOT EXISTS idx_twibbon_frames_group ON public.twibbon_frames(target_group_id);
CREATE INDEX IF NOT EXISTS idx_twibbon_filters_role ON public.twibbon_filters(target_role);
CREATE INDEX IF NOT EXISTS idx_twibbon_filters_group ON public.twibbon_filters(target_group_id);

-- ========== STORAGE ==========
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'twibbon-assets',
  'twibbon-assets',
  true,
  52428800, -- 50MB
  ARRAY['image/png', 'image/jpeg', 'video/webm']
) ON CONFLICT (id) DO NOTHING;

-- Public read access
CREATE POLICY "Public Read Access"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'twibbon-assets');

-- Insert initial dummy frames (will be updated by admin later)
INSERT INTO public.twibbon_frames (name, video_url, target_role)
VALUES 
  ('Twibbon Panitia', 'https://example.com/twibbon_panitia.webm', 'panitia'),
  ('Twibbon Peserta', 'https://example.com/twibbon_peserta.webm', 'participant')
ON CONFLICT DO NOTHING;
