-- Giving a club its admin on a live database, from the SQL editor. No password
-- is set or stored here: the account is made in Supabase Auth, and its owner
-- chooses the password in the app. See docs/club-admins.md.
--
-- These live outside `public`, so the web API can't see them, and nobody but
-- the database owner may use them.
CREATE SCHEMA IF NOT EXISTS admin_tools;
REVOKE ALL ON SCHEMA admin_tools FROM PUBLIC;

CREATE OR REPLACE FUNCTION admin_tools.add_club_admin(p_email TEXT, p_club TEXT)
RETURNS TEXT LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  v_email TEXT := lower(trim(p_email));
  v_user UUID;
  v_confirmed TIMESTAMPTZ;
  v_role TEXT;
  v_club public.clubs%ROWTYPE;
  v_other TEXT;
BEGIN
  SELECT id, email_confirmed_at INTO v_user, v_confirmed FROM auth.users WHERE lower(email) = v_email;
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'There is no account for %. Add it first: Authentication, Users, Add user.', v_email;
  END IF;
  -- Anyone can type any address into sign-up; only its owner can confirm it
  IF v_confirmed IS NULL THEN
    RAISE EXCEPTION '% is not confirmed yet. Its owner has to open the link we emailed them.', v_email;
  END IF;

  SELECT * INTO v_club FROM public.clubs WHERE slug = lower(trim(p_club));
  IF NOT FOUND THEN
    RAISE EXCEPTION 'There is no club "%". Use one of: %', p_club,
      (SELECT string_agg(slug, ', ' ORDER BY slug) FROM public.clubs);
  END IF;

  SELECT role INTO v_role FROM public.profiles WHERE id = v_user;
  IF v_role = 'super_admin' THEN
    RAISE EXCEPTION '% already manages every club.', v_email;
  END IF;
  -- The app shows one club to each admin
  SELECT c.slug INTO v_other FROM public.club_admins a JOIN public.clubs c ON c.id = a.club_id
    WHERE a.user_id = v_user AND a.club_id <> v_club.id LIMIT 1;
  IF v_other IS NOT NULL THEN
    RAISE EXCEPTION '% already runs %. Remove that first: one account runs one club.', v_email, v_other;
  END IF;
  IF v_role = 'club_admin' AND EXISTS (SELECT 1 FROM public.club_admins WHERE user_id = v_user AND club_id = v_club.id) THEN
    RETURN format('%s already runs %s.', v_email, v_club.name);
  END IF;

  INSERT INTO public.club_admins (club_id, user_id) VALUES (v_club.id, v_user) ON CONFLICT DO NOTHING;
  -- Signs them out, so the app comes back with the admin screens
  UPDATE public.profiles SET role = 'club_admin', token_version = token_version + 1, updated_at = now()
    WHERE id = v_user;
  RETURN format('%s now runs %s. They sign in on the Admin tab.', v_email, v_club.name);
END;
$$;

CREATE OR REPLACE FUNCTION admin_tools.remove_club_admin(p_email TEXT)
RETURNS TEXT LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  v_email TEXT := lower(trim(p_email));
  v_user UUID;
BEGIN
  SELECT id INTO v_user FROM public.profiles WHERE lower(email) = v_email;
  DELETE FROM public.club_admins WHERE user_id = v_user;
  IF NOT FOUND THEN
    RAISE EXCEPTION '% is not a club admin.', v_email;
  END IF;
  UPDATE public.profiles
    SET role = CASE WHEN role = 'club_admin' THEN 'student' ELSE role END,
        token_version = token_version + 1, updated_at = now()
    WHERE id = v_user;
  RETURN format('%s is no longer a club admin.', v_email);
END;
$$;

REVOKE ALL ON ALL FUNCTIONS IN SCHEMA admin_tools FROM PUBLIC, anon, authenticated, service_role;

-- Every club and who runs it; a club with no admin shows an empty email
CREATE OR REPLACE VIEW admin_tools.club_admins AS
  SELECT c.slug AS club, c.name AS club_name, p.email, p.name, a.created_at AS since
  FROM public.clubs c
  LEFT JOIN public.club_admins a ON a.club_id = c.id
  LEFT JOIN public.profiles p ON p.id = a.user_id
  ORDER BY c.slug, p.email;
REVOKE ALL ON admin_tools.club_admins FROM PUBLIC, anon, authenticated, service_role;
