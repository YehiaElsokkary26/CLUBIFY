-- Files attached to club posts (PDF, PNG, JPG).
--
-- A members-only post's files must not be public, so unlike pictures this bucket
-- is private and neither the list nor the files can be reached with the app's
-- public keys. The server checks who is asking and hands out a short-lived link.
CREATE TABLE public.post_files (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  post_id    UUID NOT NULL REFERENCES public.announcements(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  mime_type  TEXT NOT NULL,
  size       INTEGER NOT NULL,
  path       TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_post_files_post ON public.post_files(post_id);

-- No policies: only the server (service role) reads or writes
ALTER TABLE public.post_files ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.post_files FROM anon, authenticated;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('post-files', 'post-files', FALSE, 8388608, ARRAY['application/pdf', 'image/png', 'image/jpeg'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;
