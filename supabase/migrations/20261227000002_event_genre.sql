-- University events get a genre, which the Events tab filters by, and a
-- "Fair" type for events like project fairs. Club events have no genre.

ALTER TABLE public.events ADD COLUMN IF NOT EXISTS genre TEXT
  CHECK (genre IN ('Technical','Fun','Career','Sports','Other'));

ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_type_check;
ALTER TABLE public.events ADD CONSTRAINT events_type_check
  CHECK (type IN ('Workshop','Competition','Talk','Social','Meeting','Bazaar','Career','Concert','Tryout','Fair'));
