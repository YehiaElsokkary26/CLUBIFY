-- Storage for club logos, cover pictures and profile photos.
--
-- Anyone with a picture's link can view it. Nothing can be listed, added or
-- changed with the app's public keys: there are no policies on storage.objects,
-- so only the server (service role) writes here, after checking who is asking
-- and that the file really is a picture.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('pictures', 'pictures', TRUE, 2097152, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;
