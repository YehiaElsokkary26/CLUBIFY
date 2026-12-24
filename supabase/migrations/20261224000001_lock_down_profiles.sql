-- Security fix #1 and #2 (docs/audit/01_security_fix_plan.md, step A1).
--
-- #1: profiles_update_own let a signed-in user update every column of their
-- own row through the REST API, including role, so a student could make
-- themselves super_admin. Users can now update only the columns they edit in
-- the app. role, warnings, email, guc_id and profile_completion are changed
-- only by the server (service role) and by SECURITY DEFINER functions.
--
-- #2: profiles_select_all made every profile, email and GUC ID included,
-- readable by anyone, even signed out. Users now read only their own row.
-- The API reads profiles with the service role, so the app is unaffected.

DROP POLICY IF EXISTS "profiles_select_all" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;

CREATE POLICY "profiles_select_own" ON public.profiles
  FOR SELECT TO authenticated USING (auth.uid() = id);

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Rows are created by the on_auth_user_created trigger and removed by the
-- auth.users cascade, never directly by users.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.profiles FROM anon, authenticated;
GRANT UPDATE (name, nickname, bio, avatar_url, faculty, year, updated_at)
  ON public.profiles TO authenticated;
