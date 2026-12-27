-- Tryouts have a sport (and a team, only when the announcement names one).
-- Students follow sports and ask to be reminded of events. Only the server
-- reads or writes those two lists.

ALTER TABLE public.events ADD COLUMN IF NOT EXISTS sport TEXT
  CHECK (sport IN ('Football','Basketball','Other'));
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS team TEXT
  CHECK (team IN ('Men','Women'));
UPDATE public.events SET sport = 'Other' WHERE type = 'Tryout' AND sport IS NULL;
ALTER TABLE public.events ADD CONSTRAINT events_sport_only_tryouts
  CHECK (type = 'Tryout' OR (sport IS NULL AND team IS NULL));

CREATE TABLE IF NOT EXISTS public.sport_follows (
  user_id     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  sport       TEXT NOT NULL CHECK (sport IN ('Football','Basketball','Other')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, sport)
);

CREATE TABLE IF NOT EXISTS public.event_reminders (
  user_id     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  event_id    UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, event_id)
);

ALTER TABLE public.sport_follows   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_reminders ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.sport_follows, public.event_reminders FROM anon, authenticated;
