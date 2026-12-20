-- ============================================================
-- Discover feed: club posts get an image and a display author,
-- and students can save posts and events to their profile.
-- ============================================================

ALTER TABLE public.announcements ADD COLUMN IF NOT EXISTS image_url   TEXT;
ALTER TABLE public.announcements ADD COLUMN IF NOT EXISTS author_name TEXT;

CREATE INDEX IF NOT EXISTS idx_announcements_created ON public.announcements(created_at DESC);

-- One row per item a student saved from the Discover feed
CREATE TABLE IF NOT EXISTS public.saves (
  user_id     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  item_kind   TEXT NOT NULL CHECK (item_kind IN ('event','post')),
  item_id     UUID NOT NULL,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, item_kind, item_id)
);

ALTER TABLE public.saves ENABLE ROW LEVEL SECURITY;
CREATE POLICY "saves_own" ON public.saves FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
