-- University events: bazaars, career fairs, concerts, team tryouts. They belong
-- to no club (club_id is empty), and a few named people may add them.

ALTER TABLE public.events ALTER COLUMN club_id DROP NOT NULL;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS signup_deadline DATE;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS link TEXT;

ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_type_check;
ALTER TABLE public.events ADD CONSTRAINT events_type_check
  CHECK (type IN ('Workshop','Competition','Talk','Social','Meeting','Bazaar','Career','Concert','Tryout'));
ALTER TABLE public.events ADD CONSTRAINT events_signup_before_date
  CHECK (signup_deadline IS NULL OR signup_deadline <= date);
ALTER TABLE public.events ADD CONSTRAINT events_link_is_web
  CHECK (link IS NULL OR link ~* '^https?://');

-- Club events stay public. University events are for signed-in accounts only,
-- which are all GUC addresses (20261224000007).
DROP POLICY IF EXISTS "events_select_all" ON public.events;
CREATE POLICY "events_select" ON public.events FOR SELECT
  USING (club_id IS NOT NULL OR auth.uid() IS NOT NULL);

-- Who may add university events. It gives no rights over any club.
-- Only the server reads or writes this table.
CREATE TABLE IF NOT EXISTS public.event_editors (
  user_id     UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.event_editors ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.event_editors FROM anon, authenticated;

CREATE OR REPLACE FUNCTION admin_tools.add_event_editor(p_email TEXT)
RETURNS TEXT LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  v_email TEXT := lower(trim(p_email));
  v_user UUID;
  v_confirmed TIMESTAMPTZ;
BEGIN
  SELECT id, email_confirmed_at INTO v_user, v_confirmed FROM auth.users WHERE lower(email) = v_email;
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'There is no account for %. They sign up in the app first.', v_email;
  END IF;
  -- Anyone can type any address into sign-up; only its owner can confirm it
  IF v_confirmed IS NULL THEN
    RAISE EXCEPTION '% is not confirmed yet. Its owner has to open the link we emailed them.', v_email;
  END IF;
  INSERT INTO public.event_editors (user_id) VALUES (v_user) ON CONFLICT DO NOTHING;
  RETURN format('%s can now add university events.', v_email);
END;
$$;

CREATE OR REPLACE FUNCTION admin_tools.remove_event_editor(p_email TEXT)
RETURNS TEXT LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  v_email TEXT := lower(trim(p_email));
BEGIN
  DELETE FROM public.event_editors e USING public.profiles p
    WHERE p.id = e.user_id AND lower(p.email) = v_email;
  IF NOT FOUND THEN
    RAISE EXCEPTION '% is not an event editor.', v_email;
  END IF;
  RETURN format('%s can no longer add university events.', v_email);
END;
$$;

REVOKE ALL ON ALL FUNCTIONS IN SCHEMA admin_tools FROM PUBLIC, anon, authenticated, service_role;
