ALTER TABLE public.twibbon_filters
  ADD COLUMN IF NOT EXISTS model_url text,
  ADD COLUMN IF NOT EXISTS model_scale numeric DEFAULT 1.0,
  ADD COLUMN IF NOT EXISTS model_offset_y numeric DEFAULT 0;

UPDATE storage.buckets
SET allowed_mime_types = array_append(allowed_mime_types, 'model/gltf-binary')
WHERE id = 'twibbon-assets'
  AND NOT ('model/gltf-binary' = ANY(allowed_mime_types));