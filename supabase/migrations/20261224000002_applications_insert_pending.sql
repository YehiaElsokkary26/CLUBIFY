-- Security fix #4 (docs/audit/01_security_fix_plan.md, step A2).
--
-- apps_insert_auth only checked user_id, so through the REST API a student
-- could insert an application that was already accepted, or set reviewer
-- fields. New applications must now be pending and unreviewed. Status
-- changes go through club admins (apps_update_admin) or the server.

DROP POLICY IF EXISTS "apps_insert_auth" ON public.applications;
CREATE POLICY "apps_insert_own_pending" ON public.applications
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND status = 'pending'
    AND reviewed_by IS NULL
    AND reviewed_at IS NULL
    AND notes IS NULL
  );

-- Admins could already update their club's applications; the WITH CHECK
-- stops them moving one to another club.
DROP POLICY IF EXISTS "apps_update_admin" ON public.applications;
CREATE POLICY "apps_update_admin" ON public.applications
  FOR UPDATE TO authenticated
  USING (public.is_club_admin(club_id))
  WITH CHECK (public.is_club_admin(club_id));
