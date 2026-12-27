-- Trips are university events with a few details of their own. Clubify lists
-- them and links to the organiser; it takes no bookings or money.

ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_type_check;
ALTER TABLE public.events ADD CONSTRAINT events_type_check
  CHECK (type IN ('Workshop','Competition','Talk','Social','Meeting','Bazaar','Career','Concert','Tryout','Fair','Trip'));

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS end_date  DATE,
  ADD COLUMN IF NOT EXISTS price     TEXT,
  ADD COLUMN IF NOT EXISTS included  TEXT,
  ADD COLUMN IF NOT EXISTS organiser TEXT,
  ADD COLUMN IF NOT EXISTS licence   TEXT,
  ADD COLUMN IF NOT EXISTS whatsapp  TEXT CHECK (whatsapp ~ '^[0-9]{8,15}$');

ALTER TABLE public.events ADD CONSTRAINT events_trip_details_only_trips
  CHECK (type = 'Trip' OR (end_date IS NULL AND price IS NULL AND included IS NULL
                           AND organiser IS NULL AND licence IS NULL AND whatsapp IS NULL));
ALTER TABLE public.events ADD CONSTRAINT events_trip_has_organiser
  CHECK (type <> 'Trip' OR btrim(coalesce(organiser, '')) <> '');
ALTER TABLE public.events ADD CONSTRAINT events_trip_ends_after_start
  CHECK (end_date IS NULL OR end_date >= date);
