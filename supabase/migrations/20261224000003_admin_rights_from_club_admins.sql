-- Security fix #5 (docs/audit/01_security_fix_plan.md, step A3).
--
-- is_club_admin() also trusted club_staff, which is the public leadership
-- board that club admins edit. Listing someone there made them an admin of
-- the club. Admin rights now come only from club_admins (managed by the
-- server) or the super_admin role.

CREATE OR REPLACE FUNCTION public.is_club_admin(club_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.club_admins WHERE club_admins.club_id = $1 AND user_id = auth.uid()
  ) OR EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'super_admin'
  );
$$;
