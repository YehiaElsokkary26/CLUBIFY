-- ============================================================
-- Clubify — align the schema with what the app and API use
-- Safe to run more than once.
-- ============================================================

-- ── Events: the app also has "Meeting" events and an optional image ──────────
ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_type_check;
ALTER TABLE public.events
  ADD CONSTRAINT events_type_check
  CHECK (type IN ('Workshop','Competition','Talk','Social','Meeting'));
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS image TEXT;

-- ── Applications: interview step, one application per student per club ──────
ALTER TABLE public.applications DROP CONSTRAINT IF EXISTS applications_status_check;
ALTER TABLE public.applications
  ADD CONSTRAINT applications_status_check
  CHECK (status IN ('pending','interview_scheduled','accepted','rejected','waitlisted'));
CREATE UNIQUE INDEX IF NOT EXISTS applications_user_club_key
  ON public.applications (user_id, club_id);
CREATE INDEX IF NOT EXISTS applications_club_idx ON public.applications (club_id);

-- ── Interview slots: optionally tied to one committee; one slot per application
ALTER TABLE public.interview_slots
  ADD COLUMN IF NOT EXISTS committee_id UUID REFERENCES public.committees(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS interview_slots_club_idx ON public.interview_slots (club_id);
CREATE UNIQUE INDEX IF NOT EXISTS interview_slots_application_key
  ON public.interview_slots (application_id) WHERE application_id IS NOT NULL;

-- ── Profiles: nickname shown in the app ──────────────────────────────────────
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS nickname TEXT;

-- ── Club admins: which accounts manage which club ────────────────────────────
-- (club_staff is the public leadership board; this table is for permissions.)
CREATE TABLE IF NOT EXISTS public.club_admins (
  club_id     UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  user_id     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (club_id, user_id)
);
CREATE INDEX IF NOT EXISTS club_admins_user_idx ON public.club_admins (user_id);
ALTER TABLE public.club_admins ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "club_admins_select_own" ON public.club_admins;
CREATE POLICY "club_admins_select_own" ON public.club_admins
  FOR SELECT USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS club_follows_user_idx ON public.club_follows (user_id);

-- is_club_admin now also honours club_admins
CREATE OR REPLACE FUNCTION public.is_club_admin(club_id UUID)
RETURNS BOOLEAN LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.club_admins WHERE club_id = $1 AND user_id = auth.uid()
  ) OR EXISTS (
    SELECT 1 FROM public.club_staff WHERE club_id = $1 AND user_id = auth.uid()
  ) OR EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'super_admin'
  );
$$;

-- ── Book an interview slot atomically ────────────────────────────────────────
-- Marks the slot booked only if it is still free and belongs to the
-- application's club, then moves the application to interview_scheduled.
-- Raises SLOT_TAKEN / NOT_FOUND / FORBIDDEN so the API can map them.
CREATE OR REPLACE FUNCTION public.book_interview_slot(
  p_slot_id UUID, p_application_id UUID, p_user_id UUID
) RETURNS public.interview_slots
LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  v_app  public.applications;
  v_slot public.interview_slots;
BEGIN
  SELECT * INTO v_app FROM public.applications WHERE id = p_application_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND'; END IF;
  IF v_app.user_id <> p_user_id THEN RAISE EXCEPTION 'FORBIDDEN'; END IF;

  -- Release a slot this application booked before (rescheduling)
  UPDATE public.interview_slots
     SET is_booked = FALSE, booked_by = NULL, application_id = NULL
   WHERE application_id = p_application_id AND id <> p_slot_id;

  UPDATE public.interview_slots
     SET is_booked = TRUE, booked_by = p_user_id, application_id = p_application_id
   WHERE id = p_slot_id
     AND club_id = v_app.club_id
     AND (is_booked = FALSE OR application_id = p_application_id)
  RETURNING * INTO v_slot;
  IF NOT FOUND THEN RAISE EXCEPTION 'SLOT_TAKEN'; END IF;

  UPDATE public.applications
     SET status = 'interview_scheduled', updated_at = NOW()
   WHERE id = p_application_id;

  RETURN v_slot;
END;
$$;

-- Only the API (service role) may call it; it trusts p_user_id.
REVOKE ALL ON FUNCTION public.book_interview_slot(UUID, UUID, UUID) FROM PUBLIC;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.book_interview_slot(UUID, UUID, UUID) FROM anon, authenticated';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.book_interview_slot(UUID, UUID, UUID) TO service_role';
  END IF;
END $$;
