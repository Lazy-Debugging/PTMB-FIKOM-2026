-- PTMB 2026 - Add screen placements

ALTER TABLE public.twibbon_filters DROP CONSTRAINT IF EXISTS twibbon_filters_ar_placement_check;

ALTER TABLE public.twibbon_filters
ADD CONSTRAINT twibbon_filters_ar_placement_check 
CHECK (ar_placement IN ('forehead', 'eyes', 'nose', 'mouth', 'full_face', 'cheeks', 'left_cheek', 'right_cheek', 'screen_bottom_left', 'screen_bottom_right'));
