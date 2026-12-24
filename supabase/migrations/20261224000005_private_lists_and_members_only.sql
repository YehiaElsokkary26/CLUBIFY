-- Security fixes #7, #8 and #10 (docs/audit/01_security_fix_plan.md, step A5).
-- The API reads these tables with the service role, so the app is unaffected;
-- this closes direct access through the REST API.

-- #7: who belongs to, follows or RSVPs to a club was readable by anyone.
-- Now: the person themselves, and that club's admins.
DROP POLICY IF EXISTS "members_select_all" ON public.club_members;
CREATE POLICY "members_select_own_or_admin" ON public.club_members
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_club_admin(club_id));

DROP POLICY IF EXISTS "follows_select_all" ON public.club_follows;
CREATE POLICY "follows_select_admin" ON public.club_follows
  FOR SELECT TO authenticated USING (public.is_club_admin(club_id));
-- (follows_own already lets users read and manage their own follows)

DROP POLICY IF EXISTS "rsvps_select_all" ON public.event_rsvps;
CREATE POLICY "rsvps_select_admin" ON public.event_rsvps
  FOR SELECT TO authenticated
  USING (public.is_club_admin((SELECT club_id FROM public.events WHERE id = event_id)));
-- (rsvps_own already lets users read and manage their own RSVPs)

-- Interview slots showed who booked each one. Signed-in users now see open
-- slots and their own booking; admins see all of their club's slots.
DROP POLICY IF EXISTS "slots_select_all" ON public.interview_slots;
CREATE POLICY "slots_select_open_own_or_admin" ON public.interview_slots
  FOR SELECT TO authenticated
  USING (NOT is_booked OR booked_by = auth.uid() OR public.is_club_admin(club_id));

-- #8: members-only announcements and newsletters were readable by everyone.
DROP POLICY IF EXISTS "ann_select_all" ON public.announcements;
CREATE POLICY "ann_select_visible" ON public.announcements
  FOR SELECT
  USING (audience = 'all' OR public.is_club_member(club_id) OR public.is_club_admin(club_id));

DROP POLICY IF EXISTS "news_select_all" ON public.newsletters;
CREATE POLICY "news_select_visible" ON public.newsletters
  FOR SELECT
  USING (NOT is_members_only OR public.is_club_member(club_id) OR public.is_club_admin(club_id));

-- Comments follow their announcement: the subquery runs under the reader's
-- own RLS, so a hidden announcement hides its comments too.
DROP POLICY IF EXISTS "comments_select_all" ON public.announcement_comments;
CREATE POLICY "comments_select_visible" ON public.announcement_comments
  FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.announcements a WHERE a.id = announcement_id));

-- #10: anyone, even signed out, could post unlimited anonymous feedback.
-- Posting now needs a session. No user id is stored, so it stays anonymous.
DROP POLICY IF EXISTS "feedback_insert" ON public.anonymous_feedback;
CREATE POLICY "feedback_insert_signed_in" ON public.anonymous_feedback
  FOR INSERT TO authenticated
  WITH CHECK (is_read = FALSE);
