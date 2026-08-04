-- PTMB 2026 - Add AR fields to twibbon_filters

ALTER TABLE public.twibbon_filters
ADD COLUMN IF NOT EXISTS ar_placement text CHECK (ar_placement IN ('forehead', 'eyes', 'nose', 'mouth', 'full_face')),
ADD COLUMN IF NOT EXISTS ar_scale numeric DEFAULT 1.0;
