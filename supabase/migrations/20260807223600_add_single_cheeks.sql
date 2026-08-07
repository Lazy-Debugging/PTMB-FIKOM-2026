-- PTMB 2026 - Add single cheek placements

ALTER TABLE public.twibbon_filters DROP CONSTRAINT IF EXISTS twibbon_filters_ar_placement_check;

ALTER TABLE public.twibbon_filters
ADD CONSTRAINT twibbon_filters_ar_placement_check 
CHECK (ar_placement IN ('forehead', 'eyes', 'nose', 'mouth', 'full_face', 'cheeks', 'left_cheek', 'right_cheek'));
