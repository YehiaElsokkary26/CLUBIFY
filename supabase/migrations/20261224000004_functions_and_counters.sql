-- Security fixes #12 and #13 (docs/audit/01_security_fix_plan.md, step A4).
--
-- #12: two SECURITY DEFINER functions didn't pin search_path, so a caller who
-- could create objects earlier on the path could make them run other code.
ALTER FUNCTION public.handle_new_user() SET search_path = public;
ALTER FUNCTION public.is_club_member(UUID) SET search_path = public;

-- The counter triggers ran as whoever made the change. A student following a
-- club through the REST API couldn't update clubs (RLS), so the count silently
-- stayed wrong, and once the counters are locked below it would fail outright.
-- They now run as their owner, so counts are kept right for everyone.
ALTER FUNCTION public.sync_member_count()   SECURITY DEFINER SET search_path = public;
ALTER FUNCTION public.sync_follower_count() SECURITY DEFINER SET search_path = public;
ALTER FUNCTION public.sync_rsvp_count()     SECURITY DEFINER SET search_path = public;
ALTER FUNCTION public.sync_event_rating()   SECURITY DEFINER SET search_path = public;

-- #13: club admins could overwrite member_count, follower_count, rsvp_count
-- and ratings directly. Signed-in users keep insert/update on every other
-- column; the counters are written only by the triggers and the server.
REVOKE INSERT, UPDATE ON public.clubs FROM anon, authenticated;
GRANT INSERT, UPDATE (
  name, slug, category, logo, cover_image, description, mission, founded,
  contact_email, social_links, tags, is_recruiting, recruitment_deadline,
  spots_left, spotlight, who_should_join, updated_at
) ON public.clubs TO authenticated;

REVOKE INSERT, UPDATE ON public.events FROM anon, authenticated;
GRANT INSERT (
  id, club_id, title, description, date, time, location, type, capacity,
  recap_title, recap_body, recap_published_at, image
) ON public.events TO authenticated;
GRANT UPDATE (
  title, description, date, time, location, type, capacity,
  recap_title, recap_body, recap_published_at, image, updated_at
) ON public.events TO authenticated;
